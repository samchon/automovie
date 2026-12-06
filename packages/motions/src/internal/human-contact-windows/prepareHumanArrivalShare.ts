import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * The eased share of a grip that sets the prop on a socket.
 *
 * @param w The grip, by its film-second interval.
 * @returns The minimum-jerk share at a film second, held at 0 before the grip
 *   and at 1 after it.
 */
export function prepareHumanArrivalShare(
  w: IAutoMovieMotionInterval,
): (t: number) => number {
  const { start, end }: IAutoMovieMotionInterval = w;
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    share(Math.min(1, Math.max(0, (t - start) / (end - start))));
}
