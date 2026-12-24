import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAttitudeAlong,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFacing } from "./IFacing";
import type { IFollower } from "./IFollower";
import type { ISplinePoint } from "./ISplinePoint";
import type { IWayPart } from "./IWayPart";
import { faceAlong } from "./faceAlong";
import { fitSpline } from "./fitSpline";
import { readPart } from "./readPart";
import { refuseWay } from "./refuseWay";
import { turnBetween } from "./turnBetween";

const PRODUCER = "AutoMovieKinematicsPathLaying.lay";

/** Most knots of an attitude on one way. */
const MOST_KNOTS = 4096;

/** Turn between two neighbouring attitudes up to which their four numbers are joined, degrees. */
const MOST_TURN = 90;

/** Share of the longest piece below which a piece is the rounding of a stand. */
const STANDING = 1e-9;

/** Rounding of a turn that is read from the direction of a way, degrees. */
const ROUNDING = 1e-4;

/**
 * Turn a frame with the direction of its way, with its upright axis nearest to the up
 * direction.
 *
 * Its four numbers are a spline of their own through the exact attitudes at the knots of
 * the way. An interval is halved while its middle is off by more than the tolerance. Where
 * the way stands the frame turns from the direction in which it came to the next one.
 *
 * @param start The attitude at the begin, which a way that never moves keeps.
 */
export function turnAlong(
  way: IAutoMovieStagedCurve,
  { axis, upright }: IAutoMovieStagingAttitudeAlong,
  start: IAutoMovieQuaternion,
  backward: IFollower["backward"],
  tolerance: number,
): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  const V = AutoMovieGeometryVector3;
  const forward: IAutoMovieVector3 = V.normalize(axis);
  const across: IAutoMovieVector3 = V.cross(upright, forward);
  if (V.length(across) <= 1e-6)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: null,
      expected: "An upright axis across the forward one",
      reason: "The axis that stays upright lies along the one that points forward, so it tells no attitude.",
      fix: "State an upright axis across the forward one.",
    }, ["attitude", "upright"]);
  const left: IAutoMovieVector3 = V.normalize(across);
  const follower: IFollower = {
    own: AutoMovieGeometryQuaternion.inverse(AutoMovieGeometryMath.quaternionFromBasis(left, V.cross(forward, left), forward)),
    backward,
    least: AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(Math.min(45, tolerance))),
  };
  const pieces: readonly number[] = Array.from({ length: way.times.length - 1 }, (_, piece) => piece);
  const moved: readonly number[] = pieces.map((piece) => {
    const length: number = way.times[piece + 1]! - way.times[piece]!;
    return [0, 1, 2].reduce((sum, c) => {
      const [, slope, bend, third] = way.coefficients.subarray(4 * (3 * piece + c), 4 * (3 * piece + c) + 4);
      return sum + length * (Math.abs(slope!) + length * (Math.abs(bend!) + length * Math.abs(third!)));
    }, 0);
  });
  const most: number = moved.reduce((a, b) => Math.max(a, b), 0);
  const stands: readonly boolean[] = moved.map((one) => one <= STANDING * most);
  if (most === 0)
    return {
      success: true,
      value: {
        kind: "attitude", width: 4, times: Float64Array.of(way.times[0]!, way.times.at(-1)!),
        coefficients: Float64Array.of(start.x, 0, 0, 0, start.y, 0, 0, 0, start.z, 0, 0, 0, start.w, 0, 0, 0),
      },
    };

  const times: number[] = [way.times[0]!];
  const coefficients: number[] = [];
  const append = (part: IWayPart): void => {
    times.push(...part.times.slice(1));
    coefficients.push(...part.coefficients);
  };
  let known: readonly number[] | null = null;
  const signed = (facing: IFacing): IFacing => {
    const flip: boolean = known !== null && known.reduce((sum, value, c) => sum + value * facing.turn[c]!, 0) < 0;
    return flip ? { turn: facing.turn.map((value) => -value), rate: facing.rate && facing.rate.map((value) => -value) } : facing;
  };
  const rest: readonly number[] = [0, 0, 0, 0];
  let waiting: number | null = null;
  for (let first: number = 0; first < pieces.length; ++first) {
    if (stands[first]) {
      waiting ??= way.times[first]!;
      continue;
    }
    let last: number = first;
    while (last + 1 < pieces.length && !stands[last + 1]) ++last;
    const spots: { readonly piece: number; readonly seconds: number; readonly at: number }[] = [];
    for (let piece: number = first; piece <= last; ++piece) spots.push({ piece, seconds: 0, at: way.times[piece]! });
    spots.push({ piece: last, seconds: way.times[last + 1]! - way.times[last]!, at: way.times[last + 1]! });
    const face = ({ piece, seconds }: (typeof spots)[number], side: AutoMovieCompilerSide): IFacing | null =>
      faceAlong(way, piece, seconds, side, follower);
    const upward = (at: number): IAutoMovieStagingResult<never> =>
      refuseWay(PRODUCER, {
        kind: "unsupported",
        value: at,
        expected: "A way across its own up direction",
        reason: `The way runs along its own up direction at ${at} of its parameter, so no axis is nearest to it there.`,
        fix: "State the attitude by keys, or lead the way aside.",
      }, ["attitude"]);
    for (let piece: number = first + 1; piece <= last; ++piece) {
      const at: number = way.times[piece]!;
      const before = face({ piece: piece - 1, seconds: at - way.times[piece - 1]!, at }, "left");
      const after = face({ piece, seconds: 0, at }, "right");
      if (!before || !after) return upward(at);
      const turn: number = turnBetween(before.turn, after.turn);
      if (turn > Math.max(tolerance, ROUNDING))
        return refuseWay(PRODUCER, {
          kind: "unsupported",
          value: turn,
          expected: "A way without a jump of its direction",
          reason: `The direction jumps by ${turn} degrees at ${at} of the parameter, and the turn on the spot is not laid yet.`,
          fix: "Round the corner by a turn, or state the attitude by keys.",
        }, ["attitude"]);
    }
    for (;;) {
      const facings: IFacing[] = [];
      const entry: readonly number[] | null = known;
      for (const [index, spot] of spots.entries()) {
        const facing = face(spot, index === spots.length - 1 ? "left" : "right");
        if (!facing) return upward(spot.at);
        facings.push(signed(facing));
        known = facings[index]!.turn;
      }
      const end: number = spots.length - 1;
      const part: IWayPart = fitSpline(spots.map(({ at }, index): ISplinePoint => ({
        at, value: facings[index]!.turn, bend: null, hard: false,
        slope: index === 0 ? (first > 0 ? rest : facings[0]!.rate)
          : index === end ? (last + 1 < pieces.length ? rest : facings[end]!.rate) : null,
      })));
      const added: typeof spots = [];
      for (let index: number = 0; index < end; ++index) {
        const { piece, seconds, at } = spots[index]!;
        const half: number = (spots[index + 1]!.at - at) / 2;
        const spot = { piece, seconds: seconds + half, at: at + half };
        const facing = face(spot, "right");
        if (!facing) return upward(spot.at);
        if (turnBetween(facing.turn, readPart(part, 4, spot.at)) > Math.max(tolerance, ROUNDING)) added.push(spot);
      }
      if (added.length === 0) {
        if (waiting !== null) {
          const turn: number = entry ? turnBetween(entry, facings[0]!.turn) : 0;
          if (turn > MOST_TURN)
            return refuseWay(PRODUCER, {
              kind: "unsupported",
              value: turn,
              expected: `A turn by at most ${MOST_TURN} degrees while the way stands`,
              reason: `The way goes on in a direction that is ${turn} degrees away from the one in which it came.`,
              fix: "State the attitude by keys.",
            }, ["attitude"]);
          append(fitSpline([
            { at: waiting, value: entry ?? facings[0]!.turn, slope: rest, bend: null, hard: false },
            { at: way.times[first]!, value: facings[0]!.turn, slope: rest, bend: null, hard: false },
          ]));
          waiting = null;
        }
        append(part);
        break;
      }
      if (spots.length + added.length > MOST_KNOTS)
        return refuseWay(PRODUCER, {
          kind: "range",
          value: tolerance,
          expected: `At most ${MOST_KNOTS} attitudes`,
          reason: `The attitude along this way needs more than ${MOST_KNOTS} of them for ${tolerance} degrees.`,
          fix: "State a greater tolerance of the angle.",
        }, ["tolerance", "angle"]);
      spots.push(...added);
      spots.sort((a, b) => a.at - b.at);
      known = entry;
    }
    first = last;
  }
  if (waiting !== null)
    append(fitSpline([waiting, way.times.at(-1)!].map((at) => ({ at, value: known!, slope: rest, bend: null, hard: false }))));
  return {
    success: true,
    value: { kind: "attitude", width: 4, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients) },
  };
}
