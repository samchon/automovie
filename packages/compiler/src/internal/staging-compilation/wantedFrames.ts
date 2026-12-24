import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsMotionAddition } from "@automovie/kinematics";

import type { IFrameShift } from "./IFrameShift";
import type { IMovedFrame } from "./IMovedFrame";
import type { IMovement } from "./IMovement";
import type { IMoving } from "./IMoving";
import type { IRootCurves } from "./IRootCurves";
import type { ITimed } from "./ITimed";
import { WORLD } from "./WORLD";
import { bendsOf } from "./bendsOf";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { fineTolerance } from "./fineTolerance";
import { fitMotion } from "./fitMotion";
import { frameMotion } from "./frameMotion";
import { isSameFrame } from "./isSameFrame";
import { lateBends } from "./lateBends";
import { lifeOfFrames } from "./lifeOfFrames";
import { placeFinding } from "./placeFinding";
import { relativeMotion } from "./relativeMotion";
import { secondsWithin } from "./secondsWithin";
import { shiftFrame } from "./shiftFrame";
import { statementInterval } from "./statementInterval";

/**
 * Write where each frame has to be that additions move: at its place in the movement below them,
 * moved by the sum of their shifts and turned about its own origin by the sum of their turns.
 *
 * It is written once, from a movement that has settled. So what the additions ask for stays where
 * it is while the bodies are led there.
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
    const part: IPart | null = readPart(timed, one);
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
      { added: { move, turn } },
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
          ) => readShift(axes[index]!, part.added, second, side)))),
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
    const [shift, turn]: readonly [boolean, boolean] = [parts.some((part) => part.shift), parts.some((
      part,
    ) => part.turn)];
    return [{
      targets: parts.map(({ statement: number, target, interval: time }) => ({ statement: number, target, interval: time })),
      interval,
      curves: curves.value,
      shift,
      turn,
      wanted: parts.filter((part) => part.statement === statement).map((
        { target },
      ) => ({
        statement, target,
        place: shift ? curves.value.place : null,
        attitude: turn ? curves.value.attitude : null,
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
  readonly added: AutoMovieKinematicsMotionAddition.IFrame;
  readonly shift: boolean;
  readonly turn: boolean;
}

/** Find the frames of a target. Each frame of the list stands before the one whose axes its shift has. */
function readPart(
  { staging, schedule }: ITimed,
  added: AutoMovieKinematicsMotionAddition.IFrame,
): IPart | null {
  const { addition, target } = added;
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
    added,
    shift: stated.move !== undefined,
    turn: stated.turn !== undefined,
  };
}

function readShift(
  axes: IMoving,
  { move, turn }: AutoMovieKinematicsMotionAddition.IFrame,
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
