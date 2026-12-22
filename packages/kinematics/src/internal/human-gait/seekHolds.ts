import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IClimbBar } from "./IClimbBar";
import type { IClimbBody } from "./IClimbBody";
import type { IGaitRoot } from "./IGaitRoot";

/**
 * Find the highest pair of holds between two heights.
 *
 * A pair holds one bar, as near to the body's upright line as the bar allows. It
 * holds a level bar side by side, and an upright one with the leading limb above.
 *
 * @param props.over The pair's middle lies above this height.
 * @param props.limit Neither hold passes this height.
 * @returns The middle's height and both holds, or `null` when no bar has them.
 */
export function seekHolds(props: {
  bars: readonly IClimbBar[];
  over: number;
  limit: number;
  root: IGaitRoot;
  spread: IClimbBody["hands"];
  lead: AutoMovieHumanSide;
}): { height: number; places: Record<AutoMovieHumanSide, IAutoMovieRigidTransform> } | null {
  const { bars, over, limit, root, spread, lead } = props;
  const toLeft: IAutoMovieVector3 = V.fromHeading(root.heading + 90);
  let best: ReturnType<typeof seekHolds> = null;
  for (const { frame, length } of bars) {
    const axis: IAutoMovieVector3 = Q.rotateVector(frame.rotation, { x: 1, y: 0, z: 0 });
    const upright: boolean = Math.abs(axis.y) > Math.SQRT1_2;
    const half: number = (upright ? spread.above : spread.beside) / 2;
    const room: number = length / 2 - half;
    if (room < 0) continue;
    const top: number = limit - Math.abs(axis.y) * half;
    const near: IAutoMovieVector3 = V.subtract({ ...root.position, y: top }, frame.position);
    const middle: IAutoMovieVector3 = V.addScaled(frame.position, axis, Math3.clamp(V.dot(near, axis), -room, room));
    if (middle.y > top + Film.FILM_REFINEMENT || middle.y <= over + Film.FILM_REFINEMENT) continue;
    if (best && middle.y <= best.height) continue;
    const left: number = upright ? axis.y * (lead === "left" ? 1 : -1) : V.dot(axis, toLeft);
    const reach: number = left < 0 ? -half : half;
    best = { height: middle.y, places: {
      left: { position: V.addScaled(middle, axis, reach), rotation: frame.rotation },
      right: { position: V.addScaled(middle, axis, -reach), rotation: frame.rotation },
    } };
  }
  return best;
}
