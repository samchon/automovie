import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";
import type { AutoMovieKinematicsStatementMeasuring } from "@automovie/kinematics";

import type { IMovedFrame } from "./IMovedFrame";
import { readFrameCurves } from "./readFrameCurves";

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
  return frames.flatMap((
    { targets, interval, curves, shift, turn },
  ): readonly AutoMovieKinematicsStatementMeasuring.IMoved[] => {
    const first: IMovedFrame.ITarget | undefined = targets.find((one) => holds(one.interval));
    if (first === undefined || !holds(interval)) return [];
    // At its first and at its last second it has a velocity on one side alone.
    const inside: AutoMovieCompilerSide = second <= interval.start ? "right" : second >= interval.end ? "left" : side;
    const { at, velocity } = readFrameCurves(curves.place, curves.attitude, second, inside);
    return [{ statement: first.statement, target: first.target, at, velocity, shift, turn }];
  });
}
