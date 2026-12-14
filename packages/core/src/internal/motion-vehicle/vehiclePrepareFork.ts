import type { IAutoMovieMotionVehicle } from "@automovie/interface";

import { DEG2RAD as DEGREE } from "../rotation/quaternion/DEG2RAD";

/**
 * The handlebar's steer angle that turns a two-wheeler on a path of the given
 * curvature, at its lean.
 */
export function vehiclePrepareFork(
  props: Pick<IAutoMovieMotionVehicle.IFork, "wheelbase" | "caster">,
): (
  turn: Pick<IAutoMovieMotionVehicle.IFork, "curvature" | "lean">,
) => number {
  const { wheelbase } = props;
  const caster: number = Math.cos(props.caster * DEGREE);
  return ({
    curvature,
    lean,
  }: Pick<IAutoMovieMotionVehicle.IFork, "curvature" | "lean">): number =>
    Math.atan(
      (wheelbase * curvature * Math.cos((lean ?? 0) * DEGREE)) / caster,
    ) / DEGREE;
}
