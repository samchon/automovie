import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_HIP_FLEXION } from "./HUMAN_TRUNK_POSE_HIP_FLEXION";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * The most the pelvis may tilt forward before a planted leg's hip flexion
 * passes `HIP_FLEXION`: each thigh's angle from vertical, with the knee
 * bending forward, from the law of cosines on the hip-to-ankle distance,
 * subtracted from that limit. Squatting and sitting fold the thighs, so the
 * trunk's inclination then comes more from the spine than from the pelvis, as
 * it does when the hips are already flexed.
 * Parameter body: The body.
 * Parameter root: The rig origin with the pelvis level, world metres.
 * Parameter yaw: The heading, degrees.
 * Parameter ankles: The planted ankles, world metres.
 * Returns: Degrees, at least 0.
 */
export function humanTrunkPosePelvisLimit(
  body: Pick<IAutoMovieMotionHumanBody, "rest"> & {
    measure: Pick<IAutoMovieMotionHumanBody["measure"], "thigh" | "shank">;
  },
  root: IAutoMovieVector3,
  yaw: number,
  ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
): number {
  const m: Pick<IAutoMovieMotionHumanBody["measure"], "thigh" | "shank"> =
    body.measure;
  const turn: number = (yaw * Math.PI) / 180;
  const forwardX: number = Math.sin(turn);
  const forwardZ: number = Math.cos(turn);
  let thighs: number = 0;
  for (const side of ["left", "right"] as const) {
    const rest: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!;
    const hipX: number = root.x + rest.x * forwardZ + rest.z * forwardX;
    const hipY: number = root.y + rest.y;
    const hipZ: number = root.z - rest.x * forwardX + rest.z * forwardZ;
    const ankle: IAutoMovieVector3 = ankles[side];
    const d: number = Math.min(
      m.thigh + m.shank,
      Math.hypot(ankle.x - hipX, ankle.y - hipY, ankle.z - hipZ),
    );
    const opening: number = Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          (m.thigh * m.thigh + d * d - m.shank * m.shank) / (2 * m.thigh * d),
        ),
      ),
    );
    const along: number =
      (ankle.x - hipX) * forwardX + (ankle.z - hipZ) * forwardZ;
    const toward: number = Math.atan2(along, hipY - ankle.y);
    thighs = Math.max(thighs, ((toward + opening) * 180) / Math.PI);
  }
  return Math.max(0, HUMAN_TRUNK_POSE_HIP_FLEXION - thighs);
}
