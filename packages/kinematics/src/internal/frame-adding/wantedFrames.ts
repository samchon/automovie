import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { IRootCurves } from "../curve-writing/IRootCurves";
import { fineTolerance } from "../curve-writing/fineTolerance";
import { fitMotion } from "../curve-writing/fitMotion";
import { placeFinding } from "../finding-placing/placeFinding";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD } from "../frame-moving/WORLD";
import { boundFrames } from "../frame-moving/boundFrames";
import { frameMotion } from "../frame-moving/frameMotion";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bodiesRead } from "../frame-owners/bodiesRead";
import { frameBends } from "../frame-owners/frameBends";
import { rootOfFrame } from "../frame-owners/rootOfFrame";
import { numberFrames } from "../frame-reading/numberFrames";
import { SHORTER } from "../least-work/SHORTER";
import { curveStretch } from "../least-work/curveStretch";
import { curveVariation } from "../least-work/curveVariation";
import { statementInterval } from "../least-work/statementInterval";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { requestedInstants } from "../leg-solving/requestedInstants";
import type { RateBound } from "../mass-movement/RateBound";
import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { holdsAt } from "../staged-motion/holdsAt";
import type { IFrameShift } from "./IFrameShift";
import type { IMovedFrame } from "./IMovedFrame";
import type { IMovedSource } from "./IMovedSource";
import { boundShift } from "./boundShift";
import { coversShift } from "./coversShift";
import { frameSlots } from "./frameSlots";
import { shiftFrame } from "./shiftFrame";
import { swingOn } from "./swingOn";

/**
 * Write where each frame has to be that additions move: at its place in the movement below them,
 * moved by the sum of their shifts and turned about its own origin by the sum of their turns.
 *
 * It is written once, from a movement that has settled. So what the additions ask for stays where
 * it is while the bodies are led there.
 *
 * One that swings on by its own speed gets that speed here, because no pose is known before.
 *
 * A frame whose place nobody can read keeps its place. That is told at its first addition, and
 * the other frames are moved.
 *
 * @param settled The movement with every correction and without any addition on a frame.
 */
export function wantedFrames(
  timed: ITimed,
  { pieces, added }: Pick<IMovement, "pieces" | "added">,
  sources?: Map<IMovedFrame, IMovedSource>,
): readonly IMovedFrame[] {
  const groups = new Map<number, IPart[]>();
  const slots = new Map<number, ReturnType<typeof frameSlots>>();
  const numberOf = numberFrames();
  for (const one of added.frames) {
    const read: IPart | null = readPart(timed, one, slots);
    if (read === null) continue;
    const part: IPart | null = one.moving === undefined
      ? read
      : swingOn(timed, pieces, read, one.moving);
    if (part === null) continue;
    const key = numberOf(part.frame);
    const same = groups.get(key);
    if (same === undefined) groups.set(key, [part]);
    else same.push(part);
  }

  const { staging, schedule: { seconds }, passes } = timed;
  return [...groups.entries()].flatMap(([group, all]) => {
    const live = all.flatMap((part) => {
      const interval = lifeOfFrames(staging, seconds, [part.frame, part.axes], part.interval);
      return interval === null ? [] : [{ ...part, interval }];
    });
    if (!live.length) return [];
    const borders = [...new Set(live.flatMap(({ interval }) => [interval.start, interval.end]))]
      .sort((a, b) => a - b);
    const whole = { start: borders[0]!, end: borders.at(-1)! };
    const common = lifeOfFrames(staging, seconds, live.flatMap((
      { frame, axes },
    ) => [frame, axes]), whole);
    const shift = live.some((part) => part.shift);
    const turn = live.some((part) => part.turns);
    // Keep the single fit when every active period uses the same axes
    // and degrees of freedom. Otherwise fit only what exists in each span.
    const spans = borders.slice(1).flatMap((end, i) => {
      const start = borders[i]!;
      const parts = live.filter(({ interval }) => interval.start <= start && end <= interval.end);
      return parts.length ? [{ parts, interval: { start, end } }] : [];
    });
    if (common?.start === whole.start && common.end === whole.end &&
        spans.every(({ parts }) => parts.some((part) => part.shift) === shift &&
          parts.some((part) => part.turns) === turn))
      return fit(live, whole, group);
    return spans.flatMap(({ parts, interval }) => fit(parts, interval, group));
  });

  function fit(
    parts: readonly IPart[],
    interval: IAutoMovieMotionInterval,
    group: number,
  ): readonly IMovedFrame[] {
    const { frame, statement } = parts[0]!;
    const frames: readonly IAutoMovieResolvedFrame[] = [frame, ...parts.map((
      { axes },
    ) => axes)];

    const bodies = new Set(frames.flatMap((one) => bodiesRead(staging, one)));
    // Knots of the shifts and every moment at which a reader of a moved body may ask for its pose.
    const readers = new Set<number>(parts.map((part) => part.statement));
    for (const body of bodies) {
      const row = timed.reads.bodies[body]!;
      for (const number of row.root) readers.add(number);
      for (const list of row.coordinates)
        for (const number of list) readers.add(number);
    }
    const moments: number[] = [...requestedInstants(passes)];
    for (const number of readers) {
      const one = staging.statements[number]!;
      for (const moment of [one.from, one.to, ...one.moments, ...one.cuts])
        if (moment >= 0) moments.push(seconds[moment]!);
    }
    const own: number[] = moments;
    for (const { move, turn } of parts)
      for (const curve of [move, turn])
        for (const at of listCurveKnots(curve, interval.start, interval.end))
          own.push(at);
    const bounds: ReturnType<typeof boundFrames> = boundFrames(timed, pieces, frames);
    const timeline = { ...timed, framePieces: bounds.framePieces };
    // The place and the attitude are fitted one after the other over the same parts.
    const known = new Map<string, RateBound>();
    const ratesOf = (start: number, end: number): RateBound => {
      const key: string = `${start}:${end}`;
      let rates: RateBound | undefined = known.get(key);
      if (rates === undefined) {
        const shifts = parts.map((part) => ({
          move: boundPart(part.move, part.interval, start, end),
          turn: boundPart(part.turn, part.interval, start, end),
        }));
        const place: RateBound = bounds.rates(0, start, end);
        rates = shifts.some(({ move, turn }) => move === null || turn === null)
          ? "shorter"
          : boundShift(place, shifts.map(({ move, turn }, index) => ({
              axes: () => bounds.rates(index + 1, start, end), move: move!, turn: turn!,
            })));
        known.set(key, rates);
      }
      return rates;
    };
    const cuts: readonly number[] = [
      ...frameBends(staging, seconds, pieces, frames, interval, own),
      ...bounds.knots,
    ];
    const placements = new Map<string, IAutoMovieStagingResult<IMoving>>();
    const original = (second: number, side: AutoMovieCompilerSide): IAutoMovieStagingResult<IMoving> => {
      const key: string = `${side}/${Object.is(second, -0) ? "-0" : second}`;
      const previous = placements.get(key);
      if (previous !== undefined) return previous;
      const read = frameMotion(timeline, pieces, frames, second, side);
      for (const warning of read.warnings ?? [])
        passes.tell(placeFinding(staging, statement, warning), second);
      if (!read.success) {
        placements.set(key, read);
        return read;
      }
      const [place, ...axes] = read.value as readonly [IMoving, ...IMoving[]];
      const value = shiftFrame(place, parts.map((part, index) => readShift(axes[index]!, part, second, side)));
      const result: IAutoMovieStagingResult<IMoving> = { success: true, value };
      placements.set(key, result);
      return result;
    };
    let needsSource = false;
    const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
      interval,
      bends: cuts,
      bound: (kind, start, end) => {
        const rates: RateBound = ratesOf(start, end);
        if (rates === null) return null;
        if (rates === "shorter") return SHORTER;
        return kind === "place" ? rates.place : rates.turn;
      },
      read: (second, side) => {
        const read = original(second, side);
        return read.success ? { success: true, value: relativeMotion(WORLD, read.value) } : read;
      },
      tolerance: fineTolerance(staging.staging.tolerance),
      name: "The frame that additions move",
      tell: (finding) => {
        if (finding.kind === "undecided") needsSource = true;
        passes.tell(placeFinding(staging, statement, finding));
      },
    });
    if (!curves.success) {
      curves.errors.forEach((error) =>
        passes.tell(placeFinding(staging, statement, error)),
      );
      return [];
    }
    const [shift, turns]: readonly [boolean, boolean] = [parts.some((part) => part.shift), parts.some((
      part,
    ) => part.turns)];
    const moved: IMovedFrame = {
      group,
      targets: parts.map((
        { statement: number, target, interval: time, move, turn: about },
      ) => ({ statement: number, target, interval: time, move, turn: about })),
      interval,
      curves: curves.value,
      shift,
      turn: turns,
      keeps: shift !== turns && rootOfFrame(staging, frame) >= 0,
      wanted: parts.filter((part) => part.statement === statement).map((
        { target },
      ) => ({
        statement, target,
        place: shift ? curves.value.place : null,
        attitude: turns ? curves.value.attitude : null,
      })),
      seconds: secondsWithin(interval, own),
    };
    if (needsSource && sources) {
      const reported = new Set<IAutoMovieStagingResult<IMoving>>();
      sources.set(moved, {
        cuts,
        rates: ratesOf,
        read: (second, side) => {
          const read = original(second, side);
          if (read.success) return read.value;
          if (!reported.has(read)) {
            reported.add(read);
            for (const error of read.errors)
              passes.tell(placeFinding(staging, statement, error), second);
          }
          return null;
        },
      });
    }
    return [moved];
  }
}

/** Bound a shift as `readShift` reads it over a part, or give `null` where the part passes a knot of it. */
function boundPart(
  curve: IAutoMovieStagedCurve,
  interval: IAutoMovieMotionInterval,
  start: number,
  end: number,
): Float64Array | null {
  if (!holdsAt(interval, start, "right") || !coversShift(curve, start, "right")) return new Float64Array(5);
  const stretch: ReturnType<typeof curveStretch> = curveStretch(curve, { start, end });
  return stretch && curveVariation(stretch);
}

/** One target with what it adds. */
interface IPart extends IMovedFrame.ITarget {
  readonly frame: IAutoMovieResolvedFrame;

  /** The frame whose axes state the direction. */
  readonly axes: IAutoMovieResolvedFrame;

  /** Whether it states a shift. */
  readonly shift: boolean;

  /** Whether it states a turn. */
  readonly turns: boolean;
}

/** Find the frames of a target. Each frame of the list stands before the one whose axes its shift has. */
function readPart(
  { staging, schedule }: ITimed,
  { addition, target, move, turn }: AutoMovieKinematicsMotionAddition.IFrame,
  slots: Map<number, ReturnType<typeof frameSlots>>,
): IPart | null {
  const { statement, frames } = staging.statements[addition]!;
  const stated = statement.type === "addition"
    ? statement.on[target]
    : undefined;
  if (statement.type !== "addition" || stated?.type !== "frame") return null;
  let slot = slots.get(addition);
  if (slot === undefined) slots.set(addition, slot = frameSlots(statement.on));
  const interval = statementInterval(staging.statements[addition]!, schedule);
  if (!interval) return null;
  const place: number = slot(target);
  return {
    statement: addition,
    target,
    interval,
    frame: frames[place]!,
    axes: frames[place + 1]!,
    move,
    turn,
    shift: stated.move !== undefined,
    turns: stated.turn !== undefined,
  };
}

function readShift(
  axes: IMoving,
  { interval, move, turn }: IMovedFrame.ITarget,
  second: number,
  side: AutoMovieCompilerSide,
): IFrameShift {
  const read = (curve: IAutoMovieStagedCurve): IFrameShift.IChanging => {
    if (!holdsAt(interval, second, side) || !coversShift(curve, second, side))
      return { value: { x: 0, y: 0, z: 0 }, rate: { x: 0, y: 0, z: 0 } };
    const [value, rate]: readonly [Float64Array, Float64Array] = [
      new Float64Array(3),
      new Float64Array(3),
    ];
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      side,
      value,
      rate,
    );
    return {
      value: { x: value[0]!, y: value[1]!, z: value[2]! },
      rate: { x: rate[0]!, y: rate[1]!, z: rate[2]! },
    };
  };
  return { axes, move: read(move), turn: read(turn) };
}
