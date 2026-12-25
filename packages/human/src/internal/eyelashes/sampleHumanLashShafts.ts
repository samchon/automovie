import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import { readHumanLashSeat } from "./readHumanLashSeat";

/**
 * Pose every lash of one side on the current skin.
 *
 * A shaft is rigid and keeps its root on the skin. It turns with the height of that root
 * about the eye, a share of the way that the lid itself turns, and not with the triangle
 * under it: the triangles of a margin shear and fold as the lid closes.
 *
 * @reference [charbaby](https://github.com/directed-games/charbaby): the direction of a lash
 *   from the place of its root about the eye, the roll of the upper lid and their constants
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
  for (const { row, eye, roots } of rows)
    for (const root of roots) {
      const { seat, fan, path }: typeof root = root;
      const now: AutoMovieVector3Tuple = readHumanLashSeat(positions, root);
      const before: AutoMovieVector3Tuple = direct(V.sub(seat, eye), fan, row, 0);
      const after: AutoMovieVector3Tuple = direct(V.sub(now, eye), fan, row, row === "lower" ? 0 : clamp(
        0.28 * Math.atan2(now[1] - seat[1], Math.max(0.008, seat[0] - eye[0])), -0.22, 0.13,
      ));
      // The shortest turn from one direction to the other.
      const axis: AutoMovieVector3Tuple = V.cross(before, after);
      const share: number = 1 / Math.max(1e-10, 1 + V.dot(before, after));
      for (let k: number = 0; k < path.length; k += 3) {
        const way: AutoMovieVector3Tuple = [path[k]!, path[k + 1]!, path[k + 2]!];
        const once: AutoMovieVector3Tuple = V.cross(axis, way);
        const twice: AutoMovieVector3Tuple = V.cross(axis, once);
        for (let c: number = 0; c < 3; ++c)
          points[at++] = now[c]! + way[c]! + once[c]! + share * twice[c]!;
      }
    }
}

const { clamp }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;

/** Direction in which a lash leaves the lid, for a root this far from the centre of the eye. */
function direct(
  [ahead, up]: AutoMovieVector3Tuple,
  fan: number,
  row: "upper" | "lower",
  roll: number,
): AutoMovieVector3Tuple {
  const angle: number = roll +
    clamp(0.34 * Math.atan2(up, Math.max(ahead, 0.005)) - (row === "upper" ? 0.16 : 0.15), -0.77, 0.61);
  const size: number = Math.hypot(1, fan);
  return [Math.cos(angle) / size, Math.sin(angle) / size, fan / size];
}
