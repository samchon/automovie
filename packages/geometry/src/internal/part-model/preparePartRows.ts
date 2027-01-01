import type { IAutoMovieTransform } from "@automovie/interface";

import type { ISubtreePart } from "../model-compiler/ISubtreePart";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { compose } from "../rigid-transforms/transform/compose";
import { allocateId } from "./allocateId";
import { copyChildPartRow } from "./copyChildPartRow";

interface IRowTree {
  readonly parts: ISubtreePart[];
  readonly rootLink: string;
}

/** Reserve names at every wrapper, but copy the drawing and solids only at their first use. */
export function preparePartRows() {
  interface IPlacement {
    readonly frame: IAutoMovieTransform;
    readonly inner?: IPlacement;
  }
  interface IPending {
    readonly source: readonly ISubtreePart[];
    readonly ids: readonly string[];
    readonly solids: readonly (readonly string[] | undefined)[];
    readonly placement: IPlacement;
  }
  const pending = new WeakMap<IRowTree, IPending>();

  function defer(
    tree: IRowTree, child: IRowTree, label: string, frame: IAutoMovieTransform,
    used: Map<string, number>,
  ): Map<string, string> | undefined {
    const prior = pending.get(child);
    const source = prior?.source ?? child.parts;
    // Channel names and articulated links must be resolved at their owning level.
    if (!prior && source.some((part) => part.link !== child.rootLink ||
      (part.geometry.type === "mesh" && part.geometry.mesh.targets?.length))) return undefined;
    const names = new Map<string, string>();
    const ids: string[] = [];
    const solids: (string[] | undefined)[] = [];
    for (let i = 0; i < source.length; ++i) {
      const original = prior?.ids[i] ?? source[i]!.id;
      const id = allocateId(used, `${label}:${original}`);
      names.set(original, id);
      ids.push(id);
      const count = prior ? prior.solids[i]?.length ?? 0 : source[i]!.solids.length;
      if (count > 1) solids[i] = Array.from({ length: count }, () => allocateId(used, `${id}#s`));
    }
    pending.set(tree, { source, ids, solids, placement: { frame, inner: prior?.placement } });
    return names;
  }

  function read(tree: IRowTree): ISubtreePart[] {
    const rows = pending.get(tree);
    if (!rows) return [];
    pending.delete(tree);
    const frames: IAutoMovieTransform[] = [];
    for (let p: IPlacement | undefined = rows.placement; p; p = p.inner) frames.push(p.frame);
    frames.reverse();
    // Keep the eager order, including quaternion normalization at each mount.
    let mounts: ReturnType<typeof prepareCompose>[] | undefined;
    return rows.source.map((part, index) => {
      const id = rows.ids[index]!;
      let placed = part.frameInLink;
      for (const frame of frames) {
        placed = compose(frame, placed);
        const { x, y, z } = frame.scale;
        if (x !== 1 || y !== 1 || z !== 1)
          placed = { ...placed, scale: {
            x: x * placed.scale.x, y: y * placed.scale.y, z: z * placed.scale.z,
          } };
      }
      const solids = part.solids.map((solid, i) => {
        mounts ??= frames.map((frame) => prepareCompose({
          position: frame.translation, rotation: frame.rotation,
        }));
        let transform = solid.transform;
        for (const mount of mounts) transform = mount(transform);
        return { ...solid, id: rows.solids[index]?.[i] ?? id, transform };
      });
      return copyChildPartRow(part, id, tree.rootLink, placed, part.material, solids);
    });
  }
  return { defer, read };
}
