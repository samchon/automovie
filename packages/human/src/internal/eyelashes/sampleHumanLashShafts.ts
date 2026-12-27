import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { measureHumanLidTurn } from "../eye-rig/measureHumanLidTurn";
import { turnHumanLidRay } from "../eye-rig/turnHumanLidRay";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import { readHumanLashSeat } from "./readHumanLashSeat";

/**
 * Pose every lash of one side on the current skin.
 *
 * A shaft is rigid, and so is the margin that holds its root. So it turns as the root goes
 * about the middle of the eye, and not with the triangle under it: the triangles of a margin
 * shear and fold as the lid closes.
 *
 * @reference [mGear](https://github.com/mgear-dev/mgear): the joints of a lid that turn about the middle of the eye and carry what is fixed to its edge
 *
 * @param rows The side's rows.
 * @param positions Current skin positions with the head at rest, metres.
 * @param out Receives the shafts.
 */
export function sampleHumanLashShafts(
  rows: readonly IHumanLashRow[],
  positions: ArrayLike<number>,
  out: IHumanLashShafts,
): void {
  const { points }: IHumanLashShafts = out;
  let at: number = 0;
  for (const { eye, roots } of rows)
    for (const root of roots) {
      const { seat, path }: typeof root = root;
      const now: AutoMovieVector3Tuple = readHumanLashSeat(positions, root);
      const [x, y, z]: AutoMovieVector3Tuple = measureHumanLidTurn(
        V.sub(seat, eye),
        V.sub(now, eye),
      );
      for (let k: number = 0; k < path.length; k += 3) {
        const way: AutoMovieVector3Tuple = turnHumanLidRay(
          [path[k]!, path[k + 1]!, path[k + 2]!],
          x,
          y,
          z,
        );
        for (let c: number = 0; c < 3; ++c) points[at++] = now[c]! + way[c]!;
      }
    }
}
