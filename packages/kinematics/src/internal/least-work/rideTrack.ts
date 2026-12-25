import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IBaseTrack } from "./IBaseTrack";
import type { ICurveKnot } from "./ICurveKnot";
import type { IPlaceState } from "./IPlaceState";
import { carryKnot } from "./carryKnot";
import { cutSeconds } from "./cutSeconds";
import { fitCurve } from "./fitCurve";
import { readKnot } from "./readKnot";
import { readPlace } from "./readPlace";
import { standCurve } from "../curve-writing/standCurve";

/**
 * Write what a root does on its way in the axes in which the way itself is given, or say why
 * it cannot be.
 */
export function rideTrack(
  { kind, tolerance, time }: Pick<IBaseTrack, "kind" | "tolerance" | "time">,
  track: IAutoMovieStagedCurve,
  { place, attitude }: Pick<IAutoMovieResolvedPieces, "place" | "attitude">,
  life: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve | string {
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ICurveKnot | string => {
    const way: IPlaceState | string = readPlace(place, attitude, second, side);
    return typeof way === "string"
      ? way
      : carryKnot(kind, way, readKnot(track, second, side));
  };
  if (life.end > life.start)
    return fitCurve(kind, read, cutSeconds([track, place, attitude], life, []), tolerance, time);
  const only: ICurveKnot | string = read(life.start, "right");
  return typeof only === "string" ? only : standCurve(kind, only.value, life);
}
