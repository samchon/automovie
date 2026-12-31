import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { boundMotion } from "../frame-moving/boundMotion";
import { SHORTER } from "../least-work/SHORTER";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveStretch } from "../least-work/curveStretch";
import { curveVariation } from "../least-work/curveVariation";
import type { ITimed } from "../leg-solving/ITimed";
import { listCurveKnots } from "../mass-movement/listCurveKnots";
import type { IPlayedWay } from "./IPlayedWay";

/**
 * Prepare to bound a way in the world that is stated in a frame that moves, or answer `null` for a frame without a bound.
 *
 * The way is a cubic itself, so the product rule bounds the rates of the way and of its frame together between two
 * knots of either. Its knots are listed with those of the frame.
 *
 * @param pieces The movement in which the frame is read.
 */
export function boundWay(
  timed: Pick<ITimed, "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">>,
  pieces: readonly IAutoMovieResolvedPieces[],
  { way, interval, place, attitude }: Pick<IPlayedWay, "way" | "interval" | "place" | "attitude">,
): Pick<NonNullable<ReturnType<typeof boundMotion>>, "knots" | "bound"> | null {
  const frame: ReturnType<typeof boundMotion> = boundMotion(timed, pieces, way.in);
  if (frame === null) return null;
  return {
    knots: [
      ...frame.knots,
      ...[place, attitude].flatMap((curve): readonly number[] =>
        curve === null ? [] : listCurveKnots(curve, interval.start, interval.end, false)),
    ],
    bound: (kind, start, end) => {
      const curve: IAutoMovieStagedCurve | null = kind === "attitude" ? attitude : place;
      // Without an attitude of its own the way stands turned as its frame.
      if (curve === null) return frame.bound(kind, start, end);
      const own: ReturnType<typeof curveStretch> = curveStretch(curve, { start, end });
      if (own === null) return SHORTER;
      return frame.bound(kind, start, end, kind === "attitude" ? attitudeVariation(own) : curveVariation(own));
    },
  };
}
