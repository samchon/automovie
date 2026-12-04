import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import { prepareHumanArmHermite } from "../../../posture/internal/prepareHumanArmHermite";
import type { prepareHumanArmTrajectoryEffector } from "../kinematics/prepareHumanArmTrajectoryEffector";

/*
 * Lay each arm on its carrier-relative contact path. A gap outside its
 * articulated domain follows the playback Hermite interpolant between the
 * surrounding reachable configurations. The caller admits the entire path.
 * Parameter times: Increasing frame seconds from lift to arrival.
 * Returns: The reader of the frame coordinates per arm when each moving arm has
 * a reachable interior frame, at the unchanged joint coordinates at both ends,
 * in arm order, the prepared two-bone reach for each arm and the joint-space
 * transport defining the bend preference.
 */
export function prepareHumanArmTrajectoryBridge(
  times: readonly number[],
): (
  ends: readonly (readonly [readonly number[], readonly number[]])[],
  solvers: readonly ReturnType<
    ReturnType<typeof prepareHumanArmTrajectoryEffector>
  >[],
  reference: (arm: number, ratio: number) => number[],
) => number[][][] | undefined {
  const last: number = times.length - 1;
  const start: number = times[0]!;
  const end: number = times[last]!;
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const ratios: readonly number[] = times.map((t: number): number =>
    share((t - start) / (end - start)),
  );
  return (
    ends: readonly (readonly [readonly number[], readonly number[]])[],
    solvers: readonly ReturnType<
      ReturnType<typeof prepareHumanArmTrajectoryEffector>
    >[],
    reference: (arm: number, ratio: number) => number[],
  ): number[][][] | undefined => {
    const result: number[][][] = [];
    for (let arm: number = 0; arm < ends.length; ++arm) {
      const [first, final]: readonly [readonly number[], readonly number[]] =
        ends[arm]!;
      const frames: (number[] | undefined)[] = ratios.map(
        (ratio: number, k: number): number[] | undefined =>
          k === 0
            ? [...first]
            : k === last
              ? [...final]
              : solvers[arm]!(ratio, reference(arm, ratio)),
      );
      const reached: IReachedFrame[] = frames.flatMap(
        (pose: number[] | undefined, k: number): IReachedFrame[] =>
          pose === undefined ? [] : [{ time: times[k]!, pose }],
      );
      if (reached.length === 2) return undefined;
      const curve: ReturnType<typeof prepareHumanArmHermite> | undefined =
        reached.length < frames.length
          ? prepareHumanArmHermite(
              reached.map(({ time }: IReachedFrame): number => time),
              reached.map(({ pose }: IReachedFrame): number[] => pose),
            )
          : undefined;
      result.push(
        frames.map(
          (pose: number[] | undefined, k: number): number[] =>
            pose ?? curve!(times[k]!).coordinates,
        ),
      );
    }
    return result;
  };
}

/*
 * A frame whose contact the arm reaches.
 */
interface IReachedFrame {
  /*
   * The frame's second.
   */
  time: number;

  /*
   * The arm's coordinates there.
   */
  pose: number[];
}
