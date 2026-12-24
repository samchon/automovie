import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathPlaying } from "../../services/AutoMovieKinematicsPathPlaying";
import { unrollPieces } from "../motion-addition/unrollPieces";
import { refuseWay } from "../path-laying/refuseWay";
import type { IFrameAxes } from "./IFrameAxes";
import type { ILean } from "./ILean";
import type { ILeanFault } from "./ILeanFault";
import type { IWayTurn } from "./IWayTurn";
import { MOST_PIECES } from "./MOST_PIECES";
import { composeWay } from "./composeWay";
import { findFrameAxes } from "./findFrameAxes";
import { leanWay } from "./leanWay";
import { turnWay } from "./turnWay";

const PRODUCER = "AutoMovieKinematicsPathPlaying.play";

/** Rounding of a progress, whose numbers lie between 0 and 1, and of its seconds. */
const ROUNDING = 1e-9;

/** The attitude over time, with what it adds to the error and how fast it rolls. */
interface ITurned {
  readonly curve: IAutoMovieStagedCurve;
  readonly angle: number;
  readonly roll: number | null;
}

/**
 * Write a way that is passed in a known time as cubics of the seconds.
 *
 * A curve that comes again is written out first. A balanced lean takes half of the tolerance of
 * the angle and leaves the other half to the attitude that it turns.
 */
export function playWay(
  props: AutoMovieKinematicsPathPlaying.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsPathPlaying.IPlayed> {
  const { heading, bank, begin, tolerance } = props;
  if (tolerance.distance <= 0 || tolerance.angle <= 0)
    return refuseWay(PRODUCER, {
      kind: "range",
      value: Math.min(tolerance.distance, tolerance.angle),
      expected: "A tolerance above 0",
      reason: "A cubic of a cubic is none, so a way over time always has an error, and a tolerance of 0 allows none.",
      fix: "State a tolerance above 0.",
    }, ["tolerance"]);
  if ((heading || bank) && !props.attitude)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: null,
      expected: "An attitude that the heading and the bank turn",
      reason: `A ${heading ? "heading" : "bank"} is stated, and the way has no attitude.`,
      fix: "State an attitude along the way, or leave the heading and the bank out.",
    }, ["attitude"]);
  const [place, progress]: readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve] = [unrollPieces(props.place), unrollPieces(props.progress)];
  const attitude: IAutoMovieStagedCurve | null = props.attitude && unrollPieces(props.attitude);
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

  const played = composeWay(place, progress, begin, tolerance.distance);
  if (typeof played === "number") return refuseCount("distance", played);
  const turned: IAutoMovieStagingResult<ITurned> | null = attitude && turn(attitude);
  if (turned === null || turned.success)
    return {
      success: true,
      value: {
        place: played.curve,
        attitude: turned && turned.value.curve,
        roll: turned && turned.value.roll,
        error: { distance: played.error, angle: turned ? turned.value.angle : 0 },
      },
    };
  return turned;

  function turn(along: IAutoMovieStagedCurve): IAutoMovieStagingResult<ITurned> {
    if (heading === null && bank === null) {
      const composed = composeWay(along, progress, begin, sineOf(tolerance.angle));
      return typeof composed === "number" ? refuseCount("angle", composed)
        : { success: true, value: { curve: composed.curve, angle: angleOf(composed.error), roll: null } };
    }
    const axes: IFrameAxes | null = findFrameAxes(place, along, sineOf(2 * Math.min(45, tolerance.angle)));
    if (axes === null)
      return refuseWay(PRODUCER, {
        kind: "conflict",
        value: null,
        expected: "A way that moves and is not all along its up direction",
        reason: `The way has no level direction, so a ${heading ? "heading" : "bank"} has nothing from which it counts.`,
        fix: "State the attitude by keys, or leave the heading and the bank out.",
      }, [heading ? "heading" : "bank"]);
    const headed: readonly IWayTurn[] = heading ? [{ axis: axes.up, angle: unrollPieces(heading) }] : [];
    const balanced: boolean = bank !== null && "type" in bank;
    const leaning: IAutoMovieStagingResult<ILean | null> = lean(along, axes);
    if (!leaning.success) return leaning;
    const banked: readonly IWayTurn[] = leaning.value ? [{ axis: axes.forward, angle: leaning.value.curve }] : [];
    for (const [name, turns] of [["heading", headed], ["bank", banked]] as const)
      for (const { angle } of turns)
        if (angle.times[0]! > progress.times[0]! + ROUNDING || angle.times.at(-1)! < progress.times.at(-1)! - ROUNDING)
          return refuseWay(PRODUCER, {
            kind: "conflict",
            value: angle.times.at(-1)! - angle.times[0]!,
            expected: `A ${name} from ${progress.times[0]!} to ${progress.times.at(-1)!} s`,
            reason: `The ${name} does not cover all seconds of the progress.`,
            fix: `State the ${name} for the whole way.`,
          }, [name]);
    // A balanced lean is about the direction of travel, whatever way the frame faces. A stated
    // one is about the axis that points forward after the heading.
    const composed = turnWay(along, balanced ? [...banked, ...headed] : [...headed, ...banked], progress, begin, sineOf(balanced ? tolerance.angle / 2 : tolerance.angle));
    if (typeof composed === "number") return refuseCount("angle", composed);
    return {
      success: true,
      value: { curve: composed.curve, angle: angleOf(composed.error) + (leaning.value?.error ?? 0), roll: leaning.value && fastest(leaning.value.curve) },
    };
  }

  function lean(along: IAutoMovieStagedCurve, { forward }: IFrameAxes): IAutoMovieStagingResult<ILean | null> {
    if (bank === null) return { success: true, value: null };
    if (!("type" in bank)) return { success: true, value: { curve: unrollPieces(bank), error: 0 } };
    if (bank.fall <= 0)
      return refuseWay(PRODUCER, {
        kind: "range",
        value: bank.fall,
        expected: "An acceleration of free fall above 0",
        reason: "Without weight nothing balances a turn.",
        fix: "State a gravity, or the bank as an angle.",
      }, ["bank", "fall"]);
    const directionOf = (parameter: number): number => {
      const [turning, going]: readonly [Float64Array, Float64Array] = [new Float64Array(4), new Float64Array(3)];
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(along, parameter, "right", turning, null, 0);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, parameter, "right", new Float64Array(3), going, 0);
      const [x, y, z, w]: Float64Array = turning;
      const ahead = AutoMovieGeometryQuaternion.rotateVector({ x: x!, y: y!, z: z!, w: w! }, forward);
      return AutoMovieGeometryVector3.dot(ahead, { x: going[0]!, y: going[1]!, z: going[2]! }) < 0 ? -1 : 1;
    };
    const found: ILean | ILeanFault = leanWay(place, progress, bank.fall, directionOf, tolerance.angle / 2);
    if (!("fault" in found)) return { success: true, value: found };
    if (found.fault === "count") return refuseCount("angle", found.value);
    return refuseWay(PRODUCER, found.fault === "jump" ? {
      kind: "conflict",
      value: found.value,
      expected: "A way whose bend does not jump while it is passed",
      reason: `The balanced lean jumps by ${found.value} degrees at ${found.second} s, because the bend of the way does.`,
      fix: "Ease the joint of both parts, or let the pace rest there.",
    } : {
      kind: "conflict",
      value: found.second,
      expected: "A way across its own up direction",
      reason: `The way runs along its own up direction at ${found.second} s, so a lean has no side there.`,
      fix: "State the bank as an angle.",
    }, ["bank"]);
  }

  /** Greatest speed of a curve of one number. */
  function fastest({ times, coefficients }: IAutoMovieStagedCurve): number {
    let most: number = 0;
    for (let piece: number = 0; piece < times.length - 1; ++piece) {
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * piece, 0, times[piece + 1]! - times[piece]!, 1);
      most = Math.max(most, -least, greatest);
    }
    return most;
  }

  function sineOf(degrees: number): number {
    return AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(Math.min(180, degrees) / 2));
  }

  function angleOf(sine: number): number {
    return 2 * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(sine, Math.sqrt(Math.max(0, 1 - sine * sine))));
  }

  function refuseCount(unit: "distance" | "angle", count: number): IAutoMovieStagingResult<never> {
    return refuseWay(PRODUCER, {
      kind: "range",
      value: tolerance[unit],
      expected: `At most ${MOST_PIECES} pieces`,
      reason: `The ${unit} of ${tolerance[unit]} needs ${count} pieces on this way.`,
      fix: "State a greater tolerance.",
    }, ["tolerance", unit]);
  }
}
