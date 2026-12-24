import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { IAdditionWork } from "./IAdditionWork";
import type { IDrawnUse } from "./IDrawnUse";
import type { LaidAddition } from "./LaidAddition";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { constantPieces } from "./constantPieces";
import { coordinateName } from "./coordinateName";
import { drawManner } from "./drawManner";
import { layAddition } from "./layAddition";
import { orderLags } from "./orderLags";
import { readAddition } from "./readAddition";
import { readTrack } from "./readTrack";
import { refuseAddition } from "./refuseAddition";
import { scalePieces } from "./scalePieces";
import { spanPieces } from "./spanPieces";
import { sumPieces } from "./sumPieces";

/** A coordinate with all that is added to it. */
interface ISlot {
  readonly body: number;
  readonly coordinate: number;
  readonly uses: { readonly work: IAdditionWork; readonly weight: number; readonly delay: number }[];
  readonly drawn: IAutoMovieStagedCurve[];
}

/** The greatest jump that an addition makes where it begins or ends. */
interface IJump {
  readonly size: number;
  readonly of: string;
}

/**
 * Add all laws and draws to the coordinates below them, each coordinate after those that it
 * trails, and write what moves a frame over time.
 *
 * The tolerance of a coordinate is divided evenly among its additions that are not exact. An
 * addition is written once, for the target that asks most of it.
 */
export function addLaws(props: AutoMovieKinematicsMotionAddition.IProps): IAutoMovieStagingResult<AutoMovieKinematicsMotionAddition.IAdded> {
  const { staging, schedule: { seconds }, pieces, tolerance } = props;
  const warnings: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const works: IAdditionWork[] = [];
  const changed: Map<string, ISlot> = new Map();
  const slotOf = (body: number, coordinate: number): ISlot => {
    const slot: ISlot = changed.get(`${body} ${coordinate}`) ?? { body, coordinate, uses: [], drawn: [] };
    changed.set(`${body} ${coordinate}`, slot);
    return slot;
  };
  for (const number of props.additions) {
    if (staging.statements[number]!.statement.type === "manner") {
      const drawn: IAutoMovieStagingResult<readonly IDrawnUse[]> = drawManner(props, number, movementOf);
      if (!drawn.success) return drawn;
      for (const { body, coordinate, curve } of drawn.value) slotOf(body, coordinate).drawn.push(curve);
      continue;
    }
    const work: IAutoMovieStagingResult<IAdditionWork | null> = readAddition(props, number);
    if (!work.success) return work;
    warnings.push(...(work.warnings ?? []));
    if (work.value === null) continue;
    works.push(work.value);
    for (const { body, coordinate, weight, delay } of work.value.uses) slotOf(body, coordinate).uses.push({ work: work.value, weight, delay });
  }
  const slots: readonly ISlot[] = Array.from(changed.values());
  const order: IAutoMovieStagingResult<readonly number[]> = orderLags(staging, works, slots);
  if (!order.success) return order;

  // The greatest error of a law of 1 that every target of an addition allows.
  const allowed: Map<IAdditionWork, number> = new Map(works.map((work) => [work, Infinity]));
  for (const { body, coordinate, uses } of slots) {
    const share: number = uses.filter(({ work }) => work.steps > 0).length;
    if (share === 0) continue;
    const most: number = coordinateTolerance(staging.bodies[body]!.rig, coordinate, tolerance);
    if (most === 0) return refuseAddition(uses.find(({ work }) => work.steps > 0)!.work.statement, {
      kind: "missing", value: coordinateName(staging, body, coordinate), expected: "A channel with a tolerance or a range",
      reason: `${coordinateName(staging, body, coordinate)} states neither, so nothing tells how near its curve has to come.`, fix: "State the tolerance of the channel.",
    });
    for (const { work, weight } of uses) if (work.steps > 0) allowed.set(work, Math.min(allowed.get(work)!, most / share / Math.abs(weight)));
  }
  for (const work of works)
    for (const target of work.frames) {
      const { move, turn } = frameTarget(work, target);
      allowed.set(work, Math.min(allowed.get(work)!, tolerance.distance / lengthOf(move), tolerance.angle / lengthOf(turn)));
    }

  const laid: Map<IAdditionWork, IAutoMovieStagingResult<LaidAddition | null>> = new Map();
  const sums: Map<string, IAutoMovieStagedCurve> = new Map();
  const jumps: Map<IAdditionWork, IJump> = new Map();
  for (const number of order.value) {
    const { body, coordinate, uses, drawn } = slots[number]!;
    const track: IAutoMovieStagedCurve = readTrack(pieces, body, coordinate)!;
    const terms: IAutoMovieStagedCurve[] = [track, ...drawn];
    for (const { work, weight, delay } of uses) {
      const term: IAutoMovieStagingResult<IAutoMovieStagedCurve | null> = readTerm(work, delay);
      if (!term.success) return term;
      if (term.value === null) continue;
      terms.push(scalePieces(term.value, weight));
      noteJump(work, term.value, Math.abs(weight), coordinateTolerance(staging.bodies[body]!.rig, coordinate, tolerance),
        { start: track.times[0]!, end: track.times[track.times.length - 1]! }, coordinateName(staging, body, coordinate));
    }
    if (terms.length > 1) sums.set(`${body} ${coordinate}`, sumPieces(terms, [...track.times, ...seconds]));
  }

  const frames: AutoMovieKinematicsMotionAddition.IFrame[] = [];
  for (const work of works)
    for (const target of work.frames) {
      const { move, turn, delay } = frameTarget(work, target);
      const term: IAutoMovieStagingResult<IAutoMovieStagedCurve | null> = readTerm(work, delay);
      if (!term.success) return term;
      if (term.value === null || (lengthOf(move) === 0 && lengthOf(turn) === 0)) continue;
      const over: IAutoMovieStagedCurve = sumPieces([constantPieces(0, seconds[0]!, seconds[1]!), term.value], seconds);
      frames.push({ addition: work.statement, target, move: spread(over, move), turn: spread(over, turn) });
      const film: IAutoMovieMotionInterval = { start: seconds[0]!, end: seconds[1]! };
      noteJump(work, term.value, lengthOf(move), tolerance.distance, film, `the place of target ${target}`);
      noteJump(work, term.value, lengthOf(turn), tolerance.angle, film, `the turn of target ${target}`);
    }

  for (const [work, { size, of }] of jumps)
    warnings.push(...refuseAddition(work.statement, {
      kind: "conflict", value: size, expected: "A ramp above 0, or a law that is 0 where the addition begins and ends",
      reason: `Without a ramp the addition jumps by ${size} at ${of}.`, fix: "State a ramp.",
    }).errors.map((error) => ({ ...error, severity: "warning" as const })));

  return {
    success: true,
    value: {
      pieces: pieces.filter(({ body }) => slots.some((slot) => slot.body === body && sums.has(`${body} ${slot.coordinate}`))).map((one) => ({
        ...one,
        coordinates: one.coordinates.map((curve, coordinate) => {
          const sum: IAutoMovieStagedCurve | undefined = sums.get(`${one.body} ${coordinate}`);
          return sum && one.interval.start < one.interval.end ? spanPieces(sum, one.interval.start, one.interval.end) : curve;
        }),
      })),
      frames,
    },
    ...(warnings.length > 0 ? { warnings } : {}),
  };

  function movementOf(body: number): IAutoMovieMotionInterval | null {
    const own: readonly IAutoMovieMotionInterval[] = pieces.filter((one) => one.body === body).map(({ interval }) => interval);
    const start: number = Math.min(...own.map((one) => one.start));
    const end: number = Math.max(...own.map((one) => one.end));
    return start < end ? { start, end } : null;
  }

  /** One addition for a target with a delay. It is written when the first one asks for it. */
  function readTerm(work: IAdditionWork, delay: number): IAutoMovieStagingResult<IAutoMovieStagedCurve | null> {
    let answer: IAutoMovieStagingResult<LaidAddition | null> | undefined = laid.get(work);
    if (answer === undefined) {
      const leaders: readonly (IAutoMovieStagedCurve | null)[] = work.ahead === null ? [] : Array.from(work.ahead.coordinates, (one) =>
        sums.get(`${work.ahead!.body} ${one}`) ?? readTrack(pieces, work.ahead!.body, one));
      if (leaders.some((one) => one === null)) return refuseAddition(work.statement, {
        kind: "missing", value: staging.bodies[work.ahead!.body]!.id, expected: "A movement of the body that is ahead",
        reason: "The addition trails a coordinate of which no movement was handed on.", fix: "Lay that body before this addition.",
      });
      answer = layAddition(work, allowed.get(work)!, leaders.length === 0 ? null : sumPieces(leaders as readonly IAutoMovieStagedCurve[], seconds));
      laid.set(work, answer);
    }
    if (!answer.success) return answer;
    return answer.value === null ? { success: true, value: null } : answer.value(delay);
  }

  /**
   * Keep the greatest value above `least` that an addition has where it begins or ends within
   * the movement. A swing starts with a stated jump, so only its end counts.
   */
  function noteJump(
    work: IAdditionWork, { times, coefficients }: IAutoMovieStagedCurve, weight: number, least: number, movement: IAutoMovieMotionInterval, of: string,
  ): void {
    const last: number = times.length - 1;
    const begun: number = work.begin > movement.start && work.addition.law.type !== "decay" ? Math.abs(coefficients[0]!) : 0;
    const ended: number = work.end < movement.end
      ? Math.abs(AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * (last - 1), times[last]! - times[last - 1]!)) : 0;
    const size: number = weight * Math.max(begun, ended);
    if (size > least && size > (jumps.get(work)?.size ?? 0)) jumps.set(work, { size, of });
  }

  function frameTarget({ addition }: IAdditionWork, target: number): { readonly move: IAutoMovieVector3; readonly turn: IAutoMovieVector3; readonly delay: number } {
    const none: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const stated = addition.on[target]!;
    return stated.type === "frame" ? { move: stated.move ?? none, turn: stated.turn ?? none, delay: stated.delay ?? 0 } : { move: none, turn: none, delay: 0 };
  }

  function lengthOf({ x, y, z }: IAutoMovieVector3): number {
    return Math.sqrt(x * x + y * y + z * z);
  }

  /** A curve of one number along a direction. */
  function spread({ times, coefficients }: IAutoMovieStagedCurve, { x, y, z }: IAutoMovieVector3): IAutoMovieStagedCurve {
    const along: Float64Array = new Float64Array(3 * coefficients.length);
    for (let piece: number = 0; piece < times.length - 1; ++piece)
      for (const [axis, size] of [x, y, z].entries())
        for (let power: number = 0; power < 4; ++power) along[4 * (3 * piece + axis) + power] = size * coefficients[4 * piece + power]!;
    return { kind: "place", width: 3, times, coefficients: along };
  }
}
