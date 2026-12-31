import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IMovedFrame } from "./IMovedFrame";

/** A frame that additions move at a second. */
interface IActive {
  readonly frame: IMovedFrame;

  /** The first addition that moves it then. */
  readonly target: IMovedFrame.ITarget;
}

/** List the frames that additions move at one second, each with the first addition that moves it. */
export function listActive(
  frames: readonly IMovedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
): readonly IActive[] {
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
  return frames.flatMap((frame): readonly IActive[] => {
    const { group, targets, interval } = frame;
    if (group !== undefined && preferred.get(group) !== frame) return [];
    const target: IMovedFrame.ITarget | undefined = targets.find((one) => holds(one.interval));
    return target === undefined || !holds(interval) ? [] : [{ frame, target }];
  });
}
