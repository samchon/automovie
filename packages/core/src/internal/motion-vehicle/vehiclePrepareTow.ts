import type { IAutoMovieMotionVehicle } from "@automovie/interface";

import { DEG2RAD as DEGREE } from "../rotation/quaternion/DEG2RAD";
import { prepareSwept } from "./prepareSwept";

/**
 * A towed axle's hitch angle after its hitch has travelled along a straight
 * or an arc: the trailer's tractrix, exactly.
 */
export function vehiclePrepareTow(
  props: Omit<IAutoMovieMotionVehicle.ITow, "distance">,
): (distance: number) => number {
  const { curvature, drawbar } = props;
  const start: number = props.angle * DEGREE;
  const swept: (s: number) => number = prepareSwept(
    curvature * drawbar,
    curvature,
    drawbar,
    start,
  );
  return (distance: number): number =>
    (start + 2 * swept(distance)) / DEGREE;
}
