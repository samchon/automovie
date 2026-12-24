import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieStagingResult, IAutoMovieTolerance } from "@automovie/interface";

import type { AutoMovieKinematicsPathPlaying } from "../../services/AutoMovieKinematicsPathPlaying";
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
import { easeLean } from "./easeLean";
import { findFrameAxes } from "./findFrameAxes";
import { holdProgress } from "./holdProgress";
import { leanWay } from "./leanWay";
import { playFinest } from "./playFinest";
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
 *
 * What cannot be written costs itself alone: a heading or a bank that nothing gives a meaning is
 * left out, and the rest is played.
 */
export function playWay(
  props: AutoMovieKinematicsPathPlaying.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsPathPlaying.IPlayed, AutoMovieKinematicsPathPlaying.IPlayed> {
  const { heading, bank, begin } = props;
  const findings: StagedFinding[] = [];
  const tell = (finding: Parameters<typeof refuseWay>[1], segments: readonly (string | number)[], severity: StagedFinding["severity"] = "error"): void => {
    findings.push(...refuseWay(PRODUCER, finding, segments).errors.map((one) => ({ ...one, severity })));
  };
  const tolerance: IAutoMovieTolerance = settleTolerance(props.tolerance, PRODUCER, findings);
  if ((heading || bank) && !props.attitude)
    tell({
      kind: "conflict",
      value: null,
      expected: "An attitude that the heading and the bank turn",
      reason: `A ${heading ? "heading" : "bank"} is stated, and the way has no attitude. It is played without it.`,
      fix: "State an attitude along the way, or leave the heading and the bank out.",
    }, ["course", "attitude"]);
  const place: IAutoMovieStagedCurve = unrollPieces(props.place);
  const attitude: IAutoMovieStagedCurve | null = props.attitude && keepAway(unrollPieces(props.attitude));
  const progress: IAutoMovieStagedCurve = keepOnWay(unrollPieces(props.progress));

  const played = playFinest((allowed) => composeWay(place, progress, begin, allowed), tolerance.distance)!;
  if (played.coarse) tellCount("distance", played.answer.error);
  const turned: ITurned | null = attitude && turn(attitude);
  return answerWith({
    place: played.answer.curve,
    attitude: turned && turned.curve,
    roll: turned && turned.roll,
    error: { distance: played.answer.error, angle: turned ? turned.angle : 0 },
  }, findings);

  /** The progress, at rest at the end of the way where it would pass it. */
  function keepOnWay(asked: IAutoMovieStagedCurve): IAutoMovieStagedCurve {
    const ways: readonly IAutoMovieStagedCurve[] = attitude ? [place, attitude] : [place];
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
    const { curve, passed } = clearTurns(asked);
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
    const axes: IFrameAxes | null = heading || bank ? findFrameAxes(place, along, sineOf(2 * Math.min(45, tolerance.angle))) : null;
    if ((heading || bank) && axes === null)
      tell({
        kind: "conflict",
        value: null,
        expected: "A way that moves and is not all along its up direction",
        reason: `The way has no level direction, so a ${heading ? "heading" : "bank"} has nothing from which it counts. It is played without it.`,
        fix: "State the attitude by keys, or leave the heading and the bank out.",
      }, ["course", "attitude", heading ? "heading" : "bank"]);
    const balanced: boolean = bank !== null && "type" in bank;
    const leaning: ILean | null = axes && lean(along, axes);
    const headed: readonly IWayTurn[] = axes && heading ? [{ axis: axes.up, angle: cover("heading", heading) }] : [];
    const banked: readonly IWayTurn[] = axes && leaning ? [{ axis: axes.forward, angle: leaning.curve }] : [];
    // A balanced lean is about the direction of travel, whatever way the frame faces. A stated
    // one is about the axis that points forward after the heading.
    const turns: readonly IWayTurn[] = balanced ? [...banked, ...headed] : [...headed, ...banked];
    const written = playFinest(
      (allowed) => (turns.length === 0 ? composeWay(along, progress, begin, allowed) : turnWay(along, turns, progress, begin, allowed)),
      sineOf(balanced && leaning ? tolerance.angle / 2 : tolerance.angle),
    )!;
    const angle: number = angleOf(written.answer.error) + (leaning?.error ?? 0);
    if (written.coarse) tellCount("angle", angle);
    return { curve: written.answer.curve, angle, roll: leaning && fastest(leaning.curve) };
  }

  /** A stated turn over all seconds of the progress. It stays as it is at its own ends. */
  function cover(name: "heading" | "bank", stated: IAutoMovieStagedCurve): IAutoMovieStagedCurve {
    const angle: IAutoMovieStagedCurve = unrollPieces(stated);
    const [from, to]: readonly [number, number] = [progress.times[0]!, progress.times.at(-1)!];
    if (angle.times[0]! <= from + ROUNDING && angle.times.at(-1)! >= to - ROUNDING) return angle;
    tell({
      kind: "missing",
      value: angle.times.at(-1)! - angle.times[0]!,
      expected: `A ${name} from ${from} to ${to} s`,
      reason: `The ${name} does not cover all seconds of the progress. Outside of its own seconds it stays as it is at their ends.`,
      fix: `State the ${name} for the whole way.`,
    }, ["course", "attitude", name], "warning");
    return coverSeconds(angle, from, to);
  }

  function lean(along: IAutoMovieStagedCurve, { forward }: IFrameAxes): ILean | null {
    if (bank === null) return null;
    if (!("type" in bank)) return { curve: cover("bank", bank), error: 0 };
    const { fall } = bank;
    if (fall <= 0) {
      tell({
        kind: "range",
        value: fall,
        expected: "An acceleration of free fall above 0",
        reason: "Without weight nothing balances a turn, so the way is played upright.",
        fix: "State a gravity, or the bank as an angle.",
      }, ["course", "attitude", "bank"]);
      return null;
    }
    const directionOf = (parameter: number): number => {
      const [turning, going]: readonly [Float64Array, Float64Array] = [new Float64Array(4), new Float64Array(3)];
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(along, parameter, "right", turning, null, 0);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, parameter, "right", new Float64Array(3), going, 0);
      const [x, y, z, w]: Float64Array = turning;
      const ahead = AutoMovieGeometryQuaternion.rotateVector({ x: x!, y: y!, z: z!, w: w! }, forward);
      return AutoMovieGeometryVector3.dot(ahead, { x: going[0]!, y: going[1]!, z: going[2]! }) < 0 ? -1 : 1;
    };
    const { answer: found, coarse } = playFinest((allowed) => leanWay(place, progress, fall, directionOf, allowed), tolerance.angle / 2)!;
    if (coarse) tellCount("angle", found.error);
    if (found.upward !== null)
      tell({
        kind: "conflict",
        value: found.upward,
        expected: "A way across its own up direction",
        reason: `The way runs along its own up direction at ${found.upward} s, so a lean has no side there. It goes straight over from the lean before to the one behind.`,
        fix: "State the bank as an angle.",
      }, ["course", "attitude", "bank"]);
    if (found.jumps.length === 0) return found;
    const greatest = found.jumps.reduce((most, one) => (Math.abs(one.value) > Math.abs(most.value) ? one : most));
    tell({
      kind: "conflict",
      value: Math.abs(greatest.value),
      expected: "A way whose bend does not jump while it is passed",
      reason: `The balanced lean jumps by ${Math.abs(greatest.value)} degrees at ${greatest.second} s, because the bend of the way does. The frame begins to lean before it and ends behind it, and is off its balance by up to half of that.`,
      fix: "Ease the joint of both parts, or let the pace rest there.",
    }, ["course", "attitude", "bank"]);
    return { ...found, curve: easeLean(found.curve, found.jumps) };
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
