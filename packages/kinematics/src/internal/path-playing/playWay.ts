import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathPlaying } from "../../services/AutoMovieKinematicsPathPlaying";
import { refuseWay } from "../path-laying/refuseWay";
import { MOST_PIECES } from "./MOST_PIECES";
import { composeWay } from "./composeWay";

const PRODUCER = "AutoMovieKinematicsPathPlaying.play";

/** Rounding of a progress, whose numbers lie between 0 and 1. */
const ROUNDING = 1e-9;

/** Write a way that is passed in a known time as cubics of the seconds. */
export function playWay(
  props: AutoMovieKinematicsPathPlaying.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsPathPlaying.IPlayed> {
  const { place, attitude, heading, bank, progress, begin, tolerance } = props;
  if (tolerance.distance <= 0 || tolerance.angle <= 0)
    return refuseWay(PRODUCER, {
      kind: "range",
      value: Math.min(tolerance.distance, tolerance.angle),
      expected: "A tolerance above 0",
      reason: "A cubic of a cubic is none, so a way over time always has an error, and a tolerance of 0 allows none.",
      fix: "State a tolerance above 0.",
    }, ["tolerance"]);
  if ((heading || bank) && !attitude)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: null,
      expected: "An attitude that the heading and the bank turn",
      reason: `A ${heading ? "heading" : "bank"} is stated, and the way has no attitude.`,
      fix: "State an attitude along the way, or leave the heading and the bank out.",
    }, ["attitude"]);
  // @todo Turn the attitude by the heading and the bank over the seconds, bounded by the
  // rule of products, and tell how fast it rolls. A vehicle that leans into a turn needs it.
  if (heading || bank)
    return refuseWay(PRODUCER, {
      kind: "unsupported",
      value: heading ? "heading" : "bank",
      expected: "An attitude without a heading and a bank",
      reason: "The turn of the frame against its way is not written over time yet.",
      fix: "State the attitude itself along the way.",
    }, [heading ? "heading" : "bank"]);
  if ([place, attitude, progress].some((curve) => curve?.repeats))
    return refuseWay(PRODUCER, {
      kind: "unsupported",
      value: "repeats",
      expected: "A way and a progress of one pass",
      reason: "The way or its progress comes again, and only one pass is written over time.",
      fix: "Play one pass and let the played curve come again.",
    });
  for (const way of attitude ? [place, attitude] : [place])
    for (let piece: number = 0; piece < progress.times.length - 1; ++piece) {
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(
        progress.coefficients, 4 * piece, 0, progress.times[piece + 1]! - progress.times[piece]!,
      );
      const [first, last] = [way.times[0]!, way.times.at(-1)!];
      if (least >= first - ROUNDING && greatest <= last + ROUNDING) continue;
      return refuseWay(PRODUCER, {
        kind: "conflict",
        value: least < first - ROUNDING ? least : greatest,
        expected: `A progress from ${first} to ${last}`,
        reason: `The progress leaves the way behind ${progress.times[piece]!} s.`,
        fix: "End the progress where the way ends.",
      }, ["progress"]);
    }

  const half: number = Math.min(180, tolerance.angle) / 2;
  const played = composeWay(place, progress, begin, tolerance.distance);
  const turned = attitude && composeWay(attitude, progress, begin, AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(half)));
  const refuseCount = (unit: "distance" | "angle", count: number): IAutoMovieStagingResult<never> =>
    refuseWay(PRODUCER, {
      kind: "range",
      value: tolerance[unit],
      expected: `At most ${MOST_PIECES} pieces`,
      reason: `The ${unit} of ${tolerance[unit]} needs ${count} pieces on this way.`,
      fix: "State a greater tolerance.",
    }, ["tolerance", unit]);
  if (typeof played === "number") return refuseCount("distance", played);
  if (typeof turned === "number") return refuseCount("angle", turned);
  return {
    success: true,
    value: {
      place: played.curve,
      attitude: turned && turned.curve,
      roll: null,
      error: {
        distance: played.error,
        angle: turned
          ? 2 * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(turned.error, Math.sqrt(1 - turned.error ** 2)))
          : 0,
      },
    },
  };
}
