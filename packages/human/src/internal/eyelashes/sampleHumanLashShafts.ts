import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import { readHumanLashFrame } from "./readHumanLashFrame";

/**
 * Pose every lash of one side on the current skin.
 *
 * A shaft is rigid and turns with the triangle under its root, as `attach` in
 * HumanGenProc's crates/procedural/src/brows.rs at 63a1591e (MIT, Copyright (c)
 * 2026 SamG-Coder and contributors) places it.
 *
 * @param rows The side's rows.
 * @param positions Current skin positions, metres.
 * @param out Receives the shafts.
 * @throws {Error} If the triangle under a root has collapsed.
 */
export function sampleHumanLashShafts(
  rows: readonly IHumanLashRow[],
  positions: ArrayLike<number>,
  out: IHumanLashShafts,
): void {
  const frame: Float64Array = new Float64Array(12);
  const { points }: IHumanLashShafts = out;
  let at: number = 0;
  for (const { roots } of rows)
    for (const root of roots) {
      if (!readHumanLashFrame(positions, root, frame))
        throw new Error(
          `The ${root.side} ${root.row} lash ${root.order} has a degenerate posed margin at vertex ${root.corners[0]}`,
        );
      const { path }: typeof root = root;
      for (let k: number = 0; k < path.length; k += 3)
        for (let axis: number = 0; axis < 3; ++axis)
          points[at++] = frame[axis]! + path[k]! * frame[3 + axis]! +
            path[k + 1]! * frame[6 + axis]! + path[k + 2]! * frame[9 + axis]!;
    }
}
