import type { IAutoMovieMotionVehicle } from "@automovie/interface";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";

import { DEGREE } from "./DEGREE";

/**
 * A two-wheeler's lean in a steady turn: the angle at which gravity and the
 * turn's centripetal acceleration balance about the tyre contacts.
 */
export function vehiclePrepareLean(
  tyre: IAutoMovieMotionVehicle.ITyre | undefined,
): (turn: Omit<IAutoMovieMotionVehicle.ILean, "tyre">) => number {
  const ideal = ({
    speed,
    curvature,
  }: Omit<IAutoMovieMotionVehicle.ILean, "tyre">): number =>
    Math.atan((speed * speed * curvature) / AutoMovieEngineGravity.STANDARD);
  if (tyre === undefined)
    return (turn: Omit<IAutoMovieMotionVehicle.ILean, "tyre">): number =>
      (ideal(turn) + 0) / DEGREE;
  const { crown }: IAutoMovieMotionVehicle.ITyre = tyre;
  const arm: number = tyre.height - crown;
  return (turn: Omit<IAutoMovieMotionVehicle.ILean, "tyre">): number => {
    const knife: number = ideal(turn);
    return (knife + Math.asin((crown * Math.sin(knife)) / arm)) / DEGREE;
  };
}
