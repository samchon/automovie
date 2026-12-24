import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import { readHumanLashFrame } from "./readHumanLashFrame";

/**
 * Pose every lash of one side on the current skin.
 *
 * A shaft is rigid and turns with the triangle under its root. Where a pose
 * collapses that triangle, the lash has no direction and shrinks to its root.
 *
 * @reference HumanGenProc crates/procedural/src/brows.rs at 63a1591e (MIT), `attach`: the placing.
 *
 * @param rows The side's rows.
 * @param positions Current skin positions, metres.
 * @param out Receives the shafts.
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
      if (!readHumanLashFrame(positions, root, frame)) frame.fill(0, 3);
      const { path }: typeof root = root;
      for (let k: number = 0; k < path.length; k += 3)
        for (let axis: number = 0; axis < 3; ++axis)
          points[at++] = frame[axis]! + path[k]! * frame[3 + axis]! +
            path[k + 1]! * frame[6 + axis]! + path[k + 2]! * frame[9 + axis]!;
    }
}
