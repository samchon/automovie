import type { IAutoMovieGarmentWearer } from "@automovie/interface";

import { measureGarmentNormals } from "../garment-coverage/measureGarmentNormals";
import type { IUnderwearShell } from "./IUnderwearShell";
import { offsetUnderwear } from "./offsetUnderwear";
import { prepareUnderwearFan } from "./prepareUnderwearFan";
import { prepareUnderwearOwners } from "./prepareUnderwearOwners";

/**
 * Bind every anchor to the complete skin fans of its edge endpoints. Clipping
 * leaves partial fans beside a cut, whose small triangles can point almost
 * tangentially to the smooth skin. Each anchor instead follows the smooth
 * normal the skin is shaded with and the coverage check measures. Retain
 * only the triangles needed to reconstruct those endpoint normals, and each
 * shell's element owners for its contact search.
 */
export function prepareUnderwearOffset(
  wearer: IAutoMovieGarmentWearer,
  shells: readonly IUnderwearShell[],
  rows: Uint32Array | undefined,
): (
  skin: ArrayLike<number>,
  shell: IUnderwearShell,
  scratch?: Float64Array,
) => void {
  const length: number = wearer.positions.length;
  const slots: Uint32Array = new Uint32Array(length / 3);
  function row(i: number): number {
    if (!Number.isSafeInteger(i) || i < 0 || i >= slots.length)
      throw new RangeError("Invalid garment source vertex.");
    return rows ? rows[i]! : i;
  }
  function bind(shell: IUnderwearShell) {
    const anchors: number[] = [];
    // Slot zero absorbs the unused corners of incident faces.
    let count: number = 1;
    slots.fill(0);
    function slot(i: number): number {
      const r: number = row(i);
      if (!slots[r]) slots[r] = count++;
      return 3 * slots[r]!;
    }
    for (let i: number = 0; i < shell.sources.length; ++i)
      anchors.push(slot(shell.sources[i]!), slot(shell.partners[i]!));
    const corners: number[] = [];
    const faces: number[] = [];
    const indices: ArrayLike<number> = wearer.indices;
    for (let i: number = 0; i < indices.length; i += 3) {
      const a: number = row(indices[i]!);
      const b: number = row(indices[i + 1]!);
      const c: number = row(indices[i + 2]!);
      if (a === b || a === c || b === c || !(slots[a] ||
        slots[b] ||
        slots[c]))
        continue;
      corners.push(indices[i]!, indices[i + 1]!, indices[i + 2]!);
      faces.push(slots[a]!, slots[b]!, slots[c]!);
    }
    const fan = {
      points: count,
      corners: Int32Array.from(corners),
      faces: Int32Array.from(faces),
      distinct: new Uint8Array(faces.length / 3).fill(1),
    };
    const blends: ArrayLike<number> = shell.blends;
    const directions: Float64Array = new Float64Array(3 * count);
    const support = prepareUnderwearFan(fan, anchors, blends);
    function apply(skin: ArrayLike<number>, normals: Float64Array): void {
      measureGarmentNormals(skin, fan, directions, support.record);
      for (let i: number = 0; i < blends.length; ++i) {
        const a: number = anchors[2 * i]!;
        const b: number = anchors[2 * i + 1]!;
        const t: number = blends[i]!;
        for (let k: number = 0; k < 3; ++k)
          normals[3 * i +
            k] =
            (1 -
            t) * directions[a +
            k]! + t * directions[b +
            k]!;
      }
    }
    return { apply, visit: support.visit };
  }
  const plans = new Map(
    shells.map((shell: IUnderwearShell) => [shell, bind(shell)] as const),
  );
  const owners: Map<IUnderwearShell, Uint8Array> = new Map(shells.map((
    shell: IUnderwearShell,
  ) =>
    [shell, prepareUnderwearOwners(shell.indices, shell.sources.length)] as const));
  const workspace: Float64Array = new Float64Array(Math.max(0, ...shells.map(
    (shell: IUnderwearShell): number => 5 * shell.sources.length,
  )));
  return (
    skin: ArrayLike<number>,
    shell: IUnderwearShell,
    scratch?: Float64Array,
  ): void => {
    const plan = plans.get(shell);
    if (!plan || skin.length !== length)
      throw new Error("Unexpected garment binding.");
    offsetUnderwear(
      shell,
      scratch,
      (normals: Float64Array): void => plan.apply(skin, normals),
      workspace,
      owners.get(shell),
      plan.visit,
    );
  };
}
