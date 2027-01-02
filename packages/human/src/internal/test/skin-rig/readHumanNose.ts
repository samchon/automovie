import assert from "node:assert/strict";

import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ASSEMBLY } from "../../profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../../profile-loft/IHumanSkinNode";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { composeHumanSkin } from "../../profile-loft/composeHumanSkin";
import { keepOuterSkin } from "../../profile-loft/keepOuterSkin";
import { drawHumanLids } from "../../profile-loft/face/drawHumanLids";
import { drawHumanLips } from "../../profile-loft/face/drawHumanLips";
import { drawHumanNose } from "../../profile-loft/face/drawHumanNose";
import { drawHumanNostril } from "../../profile-loft/face/drawHumanNostril";
import type { layHumanFace } from "../../profile-loft/face/layHumanFace";

type IDistance = (point: AutoMovieVector3Tuple) => number;

/** The join or cut that includes both sides of this part. */
function parent(name: string, node: IHumanSkinNode = HUMAN_SKIN_ASSEMBLY): IHumanSkinNode.IBlend | undefined {
  if (typeof node === "string") return undefined;
  if (node.type === "pair") return parent(name, node.child);
  if (node.children.some((child) => typeof child !== "string" && child.type === "pair" && child.child === name)) return node;
  for (const child of node.children) {
    const found: IHumanSkinNode.IBlend | undefined = parent(name, child);
    if (found) return found;
  }
  return undefined;
}

/**
 * Read the nose on its face in millimetres. Keep the production order,
 * radii and plane of reflection. Omit only the remote joins of the ears
 * between the wing and the cut. Each query is prepared on first use.
 *
 * @returns The joined surface before and after cutting both nostrils,
 *   the bare ridge for locating its junction with the cheek, and the
 *   outermost crossing at shares of the length ahead and above the base.
 */
export function readHumanNose({ head, lids, mouth }: ReturnType<typeof layHumanFace>, drawn: IHumanSkinSketch): {
  readonly node: IHumanSkinNode.IBlend;
  /** Ordered nasal union and paired vestibular cut for contour queries. */
  readonly cutNode: IHumanSkinNode.IBlend;
  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;
  readonly body: IDistance;
  readonly cut: IDistance;
  readonly ridge: IDistance;
  readonly side: (ahead: number, over: number) => number;
  /** The same head and lips joined to both lids, before the nasal joins. */
  readonly cheek: IDistance;
  /** A single unblended original sketch, in the same frame as the join. */
  readonly original: (name: "head" | "lids") => IDistance;
  /** Ordered production union prefixes from the head through the nasal joins. */
  readonly prefixes: () => readonly (readonly [name: string, distance: IDistance])[];
  /** Foremost retained triangle forward coordinate in millimetres at `(left, up)`, or `null` if uncovered. */
  readonly mesh: (left: number, up: number, opened?: boolean) => number | null;
  readonly describe: (point: AutoMovieVector3Tuple) => string;
} {
  const { nose } = head;
  const [left, right] = lids;
  const node = parent("noseRim")!;
  const opening = parent("nostril")!;
  assert.equal(node.type, "union");
  assert.equal(opening.type, "difference");
  const sketches: Readonly<Record<string, IHumanSkinSketch>> = {
    head: drawn,
    lids: { ...drawHumanLids(head, left), half: left.half[0] },
    ...(right && { "lids.right": { ...drawHumanLids(head, right), half: right.half[0] } }),
    // Match the physical slit width used by drawHumanOpenings. The lip
    // rows are invariant, but their detail also determines the mesh grid.
    lips: drawHumanLips(head, mouth, (0.4 / 25) * mouth.half),
    ...drawHumanNose(nose),
    nostril: { ...drawHumanNostril(nose), half: nose.half },
  };
  const cutNode: IHumanSkinNode.IBlend = { ...opening, children: [node, ...opening.children.slice(1)] };
  function prepare(part: IHumanSkinNode): IDistance {
    const { tree, mirror } = composeHumanSkin(part, sketches);
    return AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  }
  let joined: IDistance | undefined;
  let opened: IDistance | undefined;
  let ridge: IDistance | undefined;
  let leaves: readonly (readonly [string, IDistance])[] | undefined;
  let stages: readonly (readonly [string, IDistance])[] | undefined;
  let solidMesh: ((left: number, up: number) => number | null) | undefined;
  let openedMesh: ((left: number, up: number) => number | null) | undefined;
  const body: IDistance = (point) => (joined ??= prepare(node))(point);
  const cut: IDistance = (point) => (opened ??= prepare(cutNode))(point);
  const bridge: IDistance = (point) => (ridge ??= AutoMovieGeometryLoftAssembly.prepareDistance({
    type: "part", name: "nose", sketch: sketches.nose!,
  }))(point);
  function prepareMesh(part: IHumanSkinNode.IBlend): (left: number, up: number) => number | null {
    const { tree, mirror } = composeHumanSkin(part, sketches);
    // Mesh without the optional face-bound diagnostic pass: the triangles are identical.
    const raw = AutoMovieGeometryLoftAssembly.mesh(tree, mirror);
    // Keep the outer connected sheet directly in mm [left, up, forward] (proper rotation + scale).
    const { positions: mm, indices } = keepOuterSkin({
      positions: raw.positions,
      indices: raw.indices,
      owners: raw.owners,
      parts: raw.parts,
      charts: raw.charts,
      notes: [],
    });
    return (x: number, y: number): number | null => {
      let foremost: number = -Infinity;
      let hit: boolean = false;
      for (let i = 0; i < indices.length; i += 3) {
        const a = 3 * indices[i]!;
        const b = 3 * indices[i + 1]!;
        const c = 3 * indices[i + 2]!;
        const ay = mm[a + 1]!, by = mm[b + 1]!, cy = mm[c + 1]!;
        if ((ay < y && by < y && cy < y) || (ay > y && by > y && cy > y)) continue;
        const ax = mm[a]!, bx = mm[b]!, cx = mm[c]!;
        if ((ax < x && bx < x && cx < x) || (ax > x && bx > x && cx > x)) continue;
        const area: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        if (area === 0) continue;
        const v: number = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area;
        const w: number = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area;
        if (v >= 0 && w >= 0 && v + w <= 1) {
          const az = mm[a + 2]!, bz = mm[b + 2]!, cz = mm[c + 2]!;
          const z: number = az + v * (bz - az) + w * (cz - az);
          if (!hit || z > foremost) foremost = z;
          hit = true;
        }
      }
      return hit ? foremost : null;
    };
  }
  // Follow the first operand back to the cheek. Each prefix retains the
  // production widths and both sides of the face, including separate lids.
  function joins(part: IHumanSkinNode): [string, IDistance][] {
    if (typeof part === "string" || part.type !== "union") return [];
    const previous = joins(part.children[0]!);
    const { tree, mirror, used } = composeHumanSkin(part, sketches);
    assert.ok(tree.type === "union");
    return [...previous, [[...used].join("+") + ` (width ${tree.radius} mm)`, AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror)]];
  }
  function originals(): NonNullable<typeof leaves> {
    return leaves ??= Object.entries(sketches).filter(([key]) => key !== "nostril").map(([key, sketch]) =>
      [key, key === "nose" ? bridge : AutoMovieGeometryLoftAssembly.prepareDistance({ type: "part", name: key, sketch })] as const);
  }
  function prefixes(): NonNullable<typeof stages> {
    return stages ??= joins(node.children[0]!);
  }
  let cheek: IDistance | undefined;
  return {
    node, cutNode, sketches, body, cut, prefixes,
    mesh: (left, up, withCut = false) => (withCut ? openedMesh ??= prepareMesh(cutNode) : solidMesh ??= prepareMesh(node))(left, up),
    cheek: (point) => {
      if (!cheek) {
        const before = prefixes().find(([key]) => key.includes("lids") && !key.includes("nose"));
        assert.ok(before, "Expected the joined cheek before the nasal ridge");
        cheek = before[1];
      }
      return cheek(point);
    },
    original: (name) => originals().find(([key]) => key === name)![1],
    ridge: bridge,
    // Only a failed observation needs the individual parts. A positive
    // distance to every part at a joined crossing measures blend growth.
    describe: (point) => {
      const parts = originals();
      const joinsSoFar = prefixes();
      return `at ${point} mm, before cutting ${body(point)}, after cutting ${cut(point)}, ` +
        `joins ${joinsSoFar.map(([key, read]) => `${key} ${read(point)}`).join(", ")}, ` +
        `original parts ${parts.map(([key, read]) => `${key} ${read(point)}`).join(", ")}`;
    },
    side: (ahead, over) => {
      const at = (x: number): number => body(nose.place(x, ahead * nose.long, -over * nose.long));
      // A ray through the cheek can begin inside the head. Walk out of
      // it before looking back for the first crossing at 0.25 mm steps.
      let x: number = nose.half + 4;
      while (x < head.tragion[0] * 2 && at(x) <= 0) x += 1;
      assert.ok(at(x) > 0, `No exterior at ${ahead}, ${over}`);
      // Bracket a change of sign. A tangency alone does not cross the skin.
      let outside: number = x;
      while (x > 0) {
        const next: number = Math.max(0, x - 0.25);
        const distance: number = at(next);
        if (distance < 0) return AutoMovieGeometryMath.bracketedRoot(at, next, outside, 0.01);
        if (distance > 0) outside = next;
        x = next;
      }
      throw new Error(`No nose at ${ahead}, ${over}`);
    },
  };
}
