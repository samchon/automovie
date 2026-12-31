import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { missGeometry } from "../geometry-result/missGeometry";

/** Find the faults of a material roll that its stations and target show alone. */
export function findViewRollFaults(
  from: number,
  to: number,
  up: AutoMovieVector3Tuple,
): IAutoMovieGeometryError[] {
  const faults: IAutoMovieGeometryError[] = [];
  // The separation `to - from` overflows binary64 where the stations straddle
  // zero farther apart than the largest double.
  if (to <= from || (from < 0 && to > Number.MAX_VALUE + from))
    faults.push(missGeometry("surface", "material roll needs increasing stations with positive separation", {
      path: "$input.roll.to",
      value: to,
    }));
  if (up.every((value: number): boolean => value === 0))
    faults.push(missGeometry("surface", "material roll target is zero", {
      path: "$input.roll.up",
      value: up,
    }));
  return faults;
}
