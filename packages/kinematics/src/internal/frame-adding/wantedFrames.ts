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
import { frameMotion } from "../frame-moving/frameMotion";
import { isSameFrame } from "../frame-moving/isSameFrame";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bendsOf } from "../frame-owners/bendsOf";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { lateBends } from "../frame-owners/lateBends";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IFrameShift } from "./IFrameShift";
import type { IMovedFrame } from "./IMovedFrame";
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
): readonly IMovedFrame[] {
  const groups: IPart[][] = [];
  for (const one of added.frames) {
    const read: IPart | null = readPart(timed, one);
    if (read === null) continue;
    const part: IPart | null = one.moving === undefined
      ? read
      : swingOn(timed, pieces, read, one.moving);
    if (part === null) continue;
    const same: IPart[] | undefined = groups.find(([first]) =>
      isSameFrame(first!.frame, part.frame),
    );
    if (same === undefined) groups.push([part]);
    else same.push(part);
  }

  const { staging, schedule: { seconds }, passes } = timed;
  return groups.flatMap((parts): readonly IMovedFrame[] => {
    const { frame, statement } = parts[0]!;
    const frames: readonly IAutoMovieResolvedFrame[] = [frame, ...parts.map((
      { axes },
    ) => axes)];
    const interval: IAutoMovieMotionInterval | null = lifeOfFrames(staging, seconds, frames, {
      start: Math.min(...parts.map((part) => part.interval.start)),
      end: Math.max(...parts.map((part) => part.interval.end)),
    });
    if (interval === null) return [];
    // What bodies carry counts for a frame that is made of others.
    const bodies: Iterable<number> = frames.some(({ type }) => type === "derived") ? staging.bodies.keys() : frames.flatMap(bodiesOfFrame);
    const own: readonly number[] = [...seconds, ...parts.flatMap((
      { move, turn },
    ) => [...move.times, ...turn.times])];
    const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
      interval,
      bends: lateBends([...own, ...bendsOf(staging, pieces, bodies)], frames),
      read: (second, side) => {
        const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, frames, second, side);
        if (!read.success) return read;
        const [place, ...axes] = read.value as readonly [IMoving, ...IMoving[]];
        return {
          success: true,
          value: relativeMotion(WORLD, shiftFrame(place, parts.map((
            part,
            index,
          ) => readShift(axes[index]!, part, second, side)))),
        };
      },
      tolerance: fineTolerance(staging.staging.tolerance),
      name: "The frame that additions move",
      tell: (finding) => passes.tell(placeFinding(staging, statement, finding)),
    });
    if (!curves.success) {
      curves.errors.forEach((error) => passes.tell(placeFinding(staging, statement, error)));
      return [];
    }
    const [shift, turns]: readonly [boolean, boolean] = [parts.some((part) => part.shift), parts.some((
      part,
    ) => part.turns)];
    return [{
      targets: parts.map(({ statement: number, target, interval: time, move, turn: about }) => ({ statement: number, target, interval: time, move, turn: about })),
      interval,
      curves: curves.value,
      shift,
      turn: turns,
      wanted: parts.filter((part) => part.statement === statement).map((
        { target },
      ) => ({
        statement, target,
        place: shift ? curves.value.place : null,
        attitude: turns ? curves.value.attitude : null,
      })),
      seconds: secondsWithin(interval, own),
    }];
  });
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
): IPart | null {
  const { statement, frames } = staging.statements[addition]!;
  const stated = statement.type === "addition"
    ? statement.on[target]
    : undefined;
  if (statement.type !== "addition" || stated?.type !== "frame") return null;
  const place: number = 2 *
    statement.on.slice(0, target).filter(({ type }) => type === "frame").length;
  return {
    statement: addition,
    target,
    interval: statementInterval(staging, schedule.seconds, addition),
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
  { move, turn }: Pick<IMovedFrame.ITarget, "move" | "turn">,
  second: number,
  side: AutoMovieCompilerSide,
): IFrameShift {
  const read = (curve: IAutoMovieStagedCurve): IFrameShift.IChanging => {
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
