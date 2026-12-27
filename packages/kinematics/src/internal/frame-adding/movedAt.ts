import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { sideWithin } from "../schedule-setting/sideWithin";
import type { IMovedFrame } from "./IMovedFrame";

/**
 * Tell where additions want their frames at one second, for the solve of a pose there.
 *
 * A frame has one entry, under the first addition that moves it at that second. So one whose
 * addition is over is asked for by the next one.
 */
export function movedAt(
  frames: readonly IMovedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsStatementMeasuring.IMoved[] {
  const holds = ({ start, end }: IAutoMovieMotionInterval): boolean => start <= second &&
    second <= end;
  const preferred = new Map<number, IMovedFrame>();
  for (const frame of frames) {
    const { group, interval } = frame;
    if (group === undefined || !holds(interval)) continue;
    if (
      !preferred.has(group) ||
      (side === "left" ? second === interval.end : second === interval.start)
    )
      preferred.set(group, frame);
  }
  return frames.flatMap((
    frame,
  ): readonly AutoMovieKinematicsStatementMeasuring.IMoved[] => {
    const { group, targets, interval, curves, shift, turn, keeps } = frame;
    if (group !== undefined && preferred.get(group) !== frame) return [];
    const first: IMovedFrame.ITarget | undefined = targets.find((
      one: IMovedFrame.ITarget,
    ): boolean => holds(one.interval));
    if (first === undefined || !holds(interval)) return [];
    const { at, velocity } = readFrameCurves(curves.place, curves.attitude, second, sideWithin(interval, second, side));
    return [{ statement: first.statement, target: first.target, at, velocity, shift, turn, ...(keeps && { keeps }) }];
  });
}
