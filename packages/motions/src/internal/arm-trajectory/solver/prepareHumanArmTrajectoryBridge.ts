import { prepareHumanArmHermite } from "../kinematics/prepareHumanArmHermite";
import type { prepareHumanArmTrajectoryEffector } from "../kinematics/prepareHumanArmTrajectoryEffector";

/**
 * Lay each arm on its carrier-relative contact path. A gap outside its
 * articulated domain follows the playback Hermite interpolant between the
 * surrounding reachable configurations. The caller admits the entire path.
 * Parameter times: Increasing frame seconds from lift to arrival.
 * Parameter ratios: The transport's progress at interior frames.
 * Returns: The reader of the interior coordinates per arm when each moving arm has
 * a reachable interior frame, at the unchanged joint coordinates at both ends,
 * in arm order, the prepared two-bone reach for each arm and the joint-space
 * transport defining the bend preference.
 */
export function prepareHumanArmTrajectoryBridge(
  times: readonly number[],
  ratios: readonly number[],
): (
  ends: readonly (readonly [readonly number[], readonly number[]])[],
  solvers: readonly ReturnType<
    ReturnType<typeof prepareHumanArmTrajectoryEffector>
  >[],
  reference: (arm: number, ratio: number) => number[],
) => number[][][] | undefined {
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
        (ratio: number): number[] | undefined =>
          solvers[arm]!(ratio, reference(arm, ratio)),
      );
      if (frames.every((pose): pose is number[] => pose !== undefined)) {
        result.push(frames);
        continue;
      }
      // Only an interior gap needs the endpoints and a fitted curve.
      const clock: number[] = [times[0]!];
      const poses: (readonly number[])[] = [first];
      for (const [index, pose] of frames.entries()) {
        if (pose === undefined) continue;
        clock.push(times[index + 1]!);
        poses.push(pose);
      }
      if (poses.length === 1) return undefined;
      clock.push(times[times.length - 1]!);
      poses.push(final);
      const curve: ReturnType<ReturnType<typeof prepareHumanArmHermite>> =
        prepareHumanArmHermite(clock)(poses);
      result.push(
        frames.map(
          (pose: number[] | undefined, k: number): number[] =>
            pose ?? curve(times[k + 1]!).coordinates,
        ),
      );
    }
    return result;
  };
}
