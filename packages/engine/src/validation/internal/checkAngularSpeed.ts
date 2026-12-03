import {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
} from "@automovie/interface";
import type { IAutoMovieViolationCollector } from "@automovie/interface";
import { MAX_ANGULAR_SPEED_DEG_PER_S } from "./MAX_ANGULAR_SPEED_DEG_PER_S";

/*
 * Index prior joints by bone and flag shared axes whose degree delta divided by
 * positive dt exceeds900deg/s.
 *
 * Temporal ordering admission owns bad dt; this helper owns adjacent-frame
 * speed policy.
 *
 * Absent prior joints are skipped and null axis angles contribute zero.
 *
 * Warnings are temporal errors at the incoming pose path with reported speed.
 *
 * Prior/current joint populations cost expected O(P+C), with O(P) map storage.
 *
 * One prior-bone map serves all three axes of each current joint.
 *
 * The map releases after one pair and only collector rows remain.
 */
export function checkAngularSpeed(
  motion: IAutoMovieMotion,
  i: number,
  kp: string,
  collector: IAutoMovieViolationCollector,
): void {
  const prev: IAutoMovieKeyframe = motion.keyframes[i - 1]!;
  const cur: IAutoMovieKeyframe = motion.keyframes[i]!;
  const dt: number = cur.time - prev.time;
  if (dt <= 0) return; // ordering/range already reported above

  const prevByBone: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(
    prev.pose.joints.map(
      (
        j: IAutoMovieJointPose,
      ): [AutoMovieHumanoidBone, IAutoMovieJointPose] => [j.bone, j],
    ),
  );
  for (const j of cur.pose.joints) {
    const p: IAutoMovieJointPose | undefined = prevByBone.get(j.bone);
    if (p === undefined) continue;
    const axes: readonly ["flexion", "abduction", "twist"] = [
      "flexion",
      "abduction",
      "twist",
    ] as const;
    for (const axis of axes) {
      const delta: number = Math.abs((j[axis] ?? 0) - (p[axis] ?? 0));
      const speed: number = delta / dt;
      if (speed > MAX_ANGULAR_SPEED_DEG_PER_S)
        collector.push(
          "temporal",
          `${kp}.pose`,
          `${j.bone} ${axis} changes ${delta.toFixed(0)}° in ${dt.toFixed(2)}s (${speed.toFixed(0)}°/s), exceeding ${MAX_ANGULAR_SPEED_DEG_PER_S}°/s`,
          speed,
        );
    }
  }
}
