import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import type { RateBound } from "../mass-movement/RateBound";
import type { IBaseTrack } from "./IBaseTrack";
import type { ICurveKnot } from "./ICurveKnot";
import type { ICurveStretch } from "./ICurveStretch";
import type { IFitProof } from "./IFitProof";
import type { IPlaceState } from "./IPlaceState";
import { SHORTER } from "./SHORTER";
import { attitudeVariation } from "./attitudeVariation";
import { carryKnot } from "./carryKnot";
import { carryVariation } from "./carryVariation";
import { curveStretch } from "./curveStretch";
import { curveVariation } from "./curveVariation";
import { cutSeconds } from "./cutSeconds";
import { fitCurve } from "./fitCurve";
import { readKnot } from "./readKnot";
import { readPlace } from "./readPlace";

/**
 * Write what a root does on its way in the axes in which the way itself is given, or say why
 * it cannot be.
 *
 * The way and the track are cubics, so their rates bound the product of both between two readings.
 *
 * @param open Receives both ends of what was written without a proof.
 */
export function rideTrack(
  { kind, tolerance, time, instants = [] }: Pick<IBaseTrack, "kind" | "tolerance" | "time" | "instants">,
  track: IAutoMovieStagedCurve,
  { place, attitude }: Pick<IAutoMovieResolvedPieces, "place" | "attitude">,
  life: IAutoMovieMotionInterval,
  open: IFitProof["open"],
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
  const wayRates = (part: IAutoMovieMotionInterval): RateBound => {
    const moves: ICurveStretch | null = place && curveStretch(place, part);
    const turns: ICurveStretch | null = attitude && curveStretch(attitude, part);
    if ((place && moves === null) || (attitude && turns === null)) return "shorter";
    return {
      place: moves ? curveVariation(moves) : new Float64Array(5),
      turn: turns ? attitudeVariation(turns) : Float64Array.of(1, 0, 0, 0, 0),
    };
  };
  const rates = (start: number, end: number): Float64Array | null => {
    const own: ICurveStretch | null = curveStretch(track, { start, end });
    return own === null
      ? SHORTER
      : carryVariation(kind, wayRates({ start, end }), curveVariation(own));
  };
  if (life.end > life.start)
    return fitCurve(kind, read, cutSeconds([track, place, attitude], life, instants), tolerance, time, false, { rates, open });
  const only: ICurveKnot | string = read(life.start, "right");
  return typeof only === "string" ? only : standCurve(kind, only.value, life);
}
