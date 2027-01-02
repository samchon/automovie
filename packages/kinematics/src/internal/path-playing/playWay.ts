import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathPlaying } from "../../services/AutoMovieKinematicsPathPlaying";
import { standCurve } from "../curve-writing/standCurve";
import { unrollPieces } from "../motion-addition/unrollPieces";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { settleTolerance } from "../staged-answers/settleTolerance";
import type { IFrameAxes } from "./IFrameAxes";
import type { ILean } from "./ILean";
import type { IWayTurn } from "./IWayTurn";
import { MOST_PIECES } from "./MOST_PIECES";
import { clearTurns } from "./clearTurns";
import { composeWay } from "./composeWay";
import { coverSeconds } from "./coverSeconds";
import { findFrameAxes } from "./findFrameAxes";
import { holdProgress } from "./holdProgress";
import { playFinest } from "./playFinest";
import { turnWay } from "./turnWay";

/**
 * Write a way that is passed in a known time as cubics of the seconds.
 *
 * A curve that comes again is written out first. A balanced lean takes half of the tolerance of
 * the angle and leaves the other half to the attitude that it turns, and so does the turn that
 * keeps a frame on its support.
 *
 * What cannot be written costs itself alone: a heading or a bank that nothing gives a meaning is
 * left out, and the rest is played.
 */
export function playWay(
  props: AutoMovieKinematicsPathPlaying.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsPathPlaying.IPlayed, AutoMovieKinematicsPathPlaying.IPlayed> {
  const { heading, balance, begin } = props;
  // The turn onto the support holds the lean of a bend already.
  const bank: typeof props.bank = balance && props.bank && "type" in props.bank
    ? null
    : props.bank;
  const findings: StagedFinding[] = [];
  const tell = (
    finding: Parameters<typeof refuseWay>[1],
    segments: readonly (string | number)[],
    severity: StagedFinding["severity"] = "error",
  ): void => {
    findings.push(
      ...refuseWay(PRODUCER, finding, segments).errors.map((one) => ({ ...one, severity })),
    );
  };
  const tolerance: IAutoMovieTolerance = settleTolerance(
    props.tolerance,
    PRODUCER,
    findings,
  );
  if ((heading || bank) && !props.attitude)
    tell({
      kind: "conflict",
      value: null,
      expected: "An attitude that the heading and the bank turn",
      reason: `A ${heading ? "heading" : "bank"} is stated, and the way has no attitude. It is played without it.`,
      fix: "State an attitude along the way, or leave the heading and the bank out.",
    }, ["course", "attitude"]);
  if (balance && !props.attitude)
    tell({
      kind: "conflict",
      value: null,
      expected: "An attitude that turns onto its support",
      reason: "The frame is to be balanced, and the way has no attitude. It is played without it.",
      fix: "State an attitude along the way or by keys.",
    }, ["course", "attitude", "balanced"]);
  if (bank !== props.bank)
    tell({
      kind: "conflict",
      value: null,
      expected: "One statement of the balance",
      reason: "The frame is balanced as a whole and its bank besides. The whole one holds the lean of every bend, so it counts alone.",
      fix: "Leave the balanced bank out.",
    }, ["course", "attitude", "bank"], "warning");
  const place: IAutoMovieStagedCurve = props.place.repeats !== undefined ? unrollPieces(props.place) : props.place;
  const attitude: IAutoMovieStagedCurve | null = props.attitude &&
    keepAway(props.attitude.repeats !== undefined ? unrollPieces(props.attitude) : props.attitude);
  const progress: IAutoMovieStagedCurve = keepOnWay(
    props.progress.repeats !== undefined ? unrollPieces(props.progress) : props.progress,
  );

  let diameter: number | undefined;
  const start = begin + progress.times[0]!;
  const finish = begin + progress.times.at(-1)!;
  // Adding finite offsets to the origin can overflow or collapse the interval.
  const fits = finish > start && finish < Infinity;
  if (!fits) {
    tell({
      kind: "range",
      value: begin,
      expected: "Distinct start and end times on the staging clock",
      reason: finish === Infinity
        ? "Adding the duration overflows the staging clock. The frame stays at its initial pose."
        : "The duration cannot be represented at this start time. The frame stays at its initial pose.",
      fix: "Choose a closer clock origin or give the path more time.",
    }, ["begin"]);
    return answerWith(
      {
        place: stay(place),
        attitude: attitude && stay(attitude),
        roll: null,
        error: { distance: extent(), angle: attitude ? 180 : 0 },
      },
      findings,
    );
  }
  const played: ReturnType<typeof playFinest<IFittedWay>> = playFinest(
    (allowed: number): IFittedWay | number =>
      composeWay(place, progress, begin, allowed),
    tolerance.distance,
    extent,
  );
  if (played === null)
    tellLimit("distance", "The place stays where it begins.");
  else if (played.coarse) tellCount("distance", played.answer.error);
  const turned: ITurned | null = attitude && turn(attitude);
  return answerWith(
    {
      place: played?.answer.curve ?? stay(place),
      attitude: turned && turned.curve,
      roll: turned && turned.roll,
      error: {
        distance: played?.answer.error ?? extent(),
        angle: turned ? turned.angle : 0,
      },
    },
    findings,
  );

  /** The bounding box diagonal bounds the distance from any point of the way to its start. */
  function extent(): number {
    if (diameter !== undefined) return diameter;
    const widths: number[] = [];
    const { cubicRange }: typeof AutoMovieGeometryCubicPieceOperations = AutoMovieGeometryCubicPieceOperations;
    for (let axis: number = 0; axis < place.width; ++axis) {
      let low: number = place.coefficients[4 * axis]!;
      let high: number = low;
      for (let piece: number = 0; piece < place.times.length - 1; ++piece) {
        const range: ReturnType<typeof cubicRange> = cubicRange(
          place.coefficients,
          4 * (place.width * piece + axis),
          0,
          place.times[piece + 1]! - place.times[piece]!,
        );
        low = Math.min(low, range.least);
        high = Math.max(high, range.greatest);
      }
      widths.push(high - low);
    }
    diameter = AutoMovieGeometryMath.norm(widths);
    return diameter;
  }

  /** Keep an unwritable channel at its initial value while the other channel plays. */
  function stay(way: IAutoMovieStagedCurve): IAutoMovieStagedCurve {
    const values: Float64Array = new Float64Array(way.width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      way,
      progress.coefficients[0]!,
      "right",
      values,
      null,
      0,
    );
    if (fits) return standCurve(way.kind, values, { start, end: finish });
    // Keep a finite piece even at the last representable second.
    const origin = Math.min(start, Number.MAX_VALUE);
    const width = Math.max(1, Math.abs(origin) * Number.EPSILON);
    return standCurve(
      way.kind,
      values,
      origin + width < Infinity
        ? { start: origin, end: origin + width }
        : { start: origin - width, end: origin },
    );
  }

  /** The progress, at rest at the end of the way where it would pass it. */
  function keepOnWay(asked: IAutoMovieStagedCurve): IAutoMovieStagedCurve {
    const ways: readonly IAutoMovieStagedCurve[] = attitude
      ? [place, attitude]
      : [place];
    const first: number = Math.max(...ways.map((way) => way.times[0]!));
    const last: number = Math.min(...ways.map((way) => way.times.at(-1)!));
    const held = holdProgress(asked, first, last, ROUNDING);
    if (held.beyond === null) return asked;
    tell({
      kind: "conflict",
      value: held.beyond,
      expected: `A progress from ${first} to ${last}`,
      reason: `The progress leaves the way at ${held.second} s and comes to ${held.beyond}. It rests at the end of the way instead.`,
      fix: "End the progress where the way ends.",
    }, ["progress"]);
    return held.curve;
  }

  /** The attitude without a place where its four numbers are all 0. */
  function keepAway(asked: IAutoMovieStagedCurve): IAutoMovieStagedCurve {
    const { curve, passed, undecided } = clearTurns(asked);
    if (undecided !== null)
      tell({
        kind: "undecided",
        value: undecided,
        expected: "An attitude whose length can be bounded away from zero",
        reason: `The turn after parameter ${undecided} could not be distinguished from a zero. The shorter turn between its ends is used.`,
        fix: "State a key near the closest approach to zero.",
      }, ["course", "attitude"]);
    if (passed !== null)
      tell({
        kind: "conflict",
        value: passed,
        expected: "An attitude whose four numbers are never all 0",
        reason: `The attitude along the way passes through 0 behind the parameter ${passed}, where it is no attitude. It turns the shorter way there, from the attitude before to the one behind.`,
        fix: "State one more key between two attitudes that lie far apart.",
      }, ["course", "attitude"]);
    return curve;
  }

  function turn(along: IAutoMovieStagedCurve): ITurned {
    const axes: IFrameAxes | null = heading || bank
      ? findFrameAxes(place, along, sineOf(2 * Math.min(45, tolerance.angle)))
      : null;
    if ((heading || bank) && axes === null)
      tell({
        kind: "conflict",
        value: null,
        expected: "A way that moves and is not all along its up direction",
        reason: `The way has no level direction, so a ${heading ? "heading" : "bank"} has nothing from which it counts. It is played without it.`,
        fix: "State the attitude by keys, or leave the heading and the bank out.",
      }, ["course", "attitude", heading ? "heading" : "bank"]);
    if (balance !== null)
      tell({
        kind: "uncalculated",
        value: null,
        expected: "An authored attitude or explicit bank angle",
        reason: "Gravity-driven equilibrium balancing is excluded from Kinematics. The way plays without gravity balance.",
        fix: "Author the attitude by keys or state an explicit bank angle.",
      }, ["course", "attitude", "balanced"]);
    const leaning: ILean | null | undefined = axes && lean();
    const headed: readonly IWayTurn[] = axes && heading
      ? [{ axis: axes.up, angle: cover("heading", heading) }]
      : [];
    const banked: readonly IWayTurn[] = axes && leaning
      ? [{ axis: axes.forward, angle: leaning.curve }]
      : [];
    const turns: readonly IWayTurn[] = [...headed, ...banked];
    const written: ReturnType<typeof playFinest<IFittedWay>> = playFinest(
      (allowed: number): IFittedWay | number => (turns.length === 0
        ? composeWay(along, progress, begin, allowed)
        : turnWay(
            along,
            null,
            turns,
            progress,
            begin,
            allowed,
          )),
      sineOf(tolerance.angle),
      (): number => 1,
    );
    if (written === null) {
      tellLimit("angle", "The attitude stays where it begins.");
      return { curve: stay(along), angle: 180, roll: null };
    }
    const lost: boolean = leaning === undefined;
    const angle: number = lost ? 180 : angleOf(written.answer.error) +
      (leaning?.error ?? 0);
    if (written.coarse) tellCount("angle", angle);
    return {
      curve: written.answer.curve,
      angle,
      roll: leaning ? fastest(leaning.curve) : null,
    };
  }

  /** A stated turn over all seconds of the progress. It stays as it is at its own ends. */
  function cover(
    name: "heading" | "bank",
    stated: IAutoMovieStagedCurve,
  ): IAutoMovieStagedCurve {
    const angle: IAutoMovieStagedCurve = stated.repeats !== undefined ? unrollPieces(stated) : stated;
    const [from, to]: readonly [number, number] = [
      progress.times[0]!,
      progress.times.at(-1)!,
    ];
    if (
      angle.times[0]! <= from + ROUNDING &&
      angle.times.at(-1)! >= to - ROUNDING
    )
      return angle;
    tell({
      kind: "missing",
      value: angle.times.at(-1)! - angle.times[0]!,
      expected: `A ${name} from ${from} to ${to} s`,
      reason: `The ${name} does not cover all seconds of the progress. Outside of its own seconds it stays as it is at their ends.`,
      fix: `State the ${name} for the whole way.`,
    }, ["course", "attitude", name], "warning");
    return coverSeconds(angle, from, to);
  }

  /** A missing or inapplicable bank gives null. */
  function lean(): ILean | null | undefined {
    if (bank === null) return null;
    if (!("type" in bank)) return { curve: cover("bank", bank), error: 0 };
    tell({
      kind: "uncalculated",
      value: null,
      expected: "An explicit bank angle curve",
      reason: "Gravity-driven balanced banking is excluded from Kinematics. The way is played upright.",
      fix: "State the bank as an explicit angle curve.",
    }, ["course", "attitude", "bank"]);
    return null;
  }

  /** Greatest speed of a curve of one number. */
  function fastest({ times, coefficients }: IAutoMovieStagedCurve): number {
    let most: number = 0;
    for (let piece: number = 0; piece < times.length - 1; ++piece) {
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients,
        4 * piece,
        0,
        times[piece + 1]! - times[piece]!,
        1,
      );
      most = Math.max(most, -least, greatest);
    }
    return most;
  }

  function sineOf(degrees: number): number {
    return AutoMovieGeometryMath.sin(
      AutoMovieGeometryMath.radians(Math.min(180, degrees) / 2),
    );
  }

  function angleOf(sine: number): number {
    return 2 *
      AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(sine, Math.sqrt(Math.max(0, 1 - sine * sine))));
  }

  function tellLimit(unit: "distance" | "angle", result: string): void {
    tell({
      kind: "range",
      value: tolerance[unit],
      expected: `At most ${MOST_PIECES} pieces`,
      reason: `Even the full range of the way does not fit in ${MOST_PIECES} pieces. ${result}`,
      fix: "Use fewer changes of direction or split the way into shorter passages.",
    }, ["tolerance", unit]);
  }

  function tellCount(unit: "distance" | "angle", error: number): void {
    tell({
      kind: "range",
      value: tolerance[unit],
      expected: `At most ${MOST_PIECES} pieces`,
      reason: `The ${unit} of ${tolerance[unit]} needs more than ${MOST_PIECES} pieces on this way. It is written with an error of up to ${error}.`,
      fix: "State a greater tolerance.",
    }, ["tolerance", unit]);
  }
}

/** A curve with a bound on the error of its approximation. */
interface IFittedWay {
  readonly curve: IAutoMovieStagedCurve;
  readonly error: number;
}

const PRODUCER = "AutoMovieKinematicsPathPlaying.play";

/** Rounding of a progress, whose numbers lie between 0 and 1, and of its seconds. */
const ROUNDING = 1e-9;

/** The attitude over time, with what it adds to the error and how fast it rolls. */
interface ITurned {
  readonly curve: IAutoMovieStagedCurve;
  readonly angle: number;
  readonly roll: number | null;
}
