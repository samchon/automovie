import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanTrunkPoseKneeAngles } from "./IHumanTrunkPoseKneeAngles";
import { humanTrunkPoseFlexionLimit } from "./humanTrunkPoseFlexionLimit";

/*
 * A knee crouch's leg angles at its lowest pose: the shank tilts forward by
 * the crouching ankle's dorsiflexion (no more than the ankle's range) plus
 * the heel lift, and the thigh by the rest of the knee flexion, refused where
 * that leaves the hip's flexion range no room before the trunk inclines.
 * Parameter knee: The knee flexion, degrees.
 * Parameter heel: The heel lift, degrees; none with the heels flat.
 * Parameter ankle: The crouching ankle's dorsiflexion, degrees (the
 * `crouch.ankle` default).
 * Parameter field: The refused field's axis.
 * Returns: The ankle's dorsiflexion, the shank's and the thigh's tilts and
 * the hip's flexion range, degrees.
 * `parameter` on `field` where the thigh's tilt reaches the hip's flexion
 * range, with the deepest knee flexion these heels allow.
 */
export function humanTrunkPoseKneeAngles(
  knee: number,
  heel: number,
  ankle: number,
  field: string,
): IHumanTrunkPoseKneeAngles {
  const dorsiflexion: number = Math.min(ankle, humanTrunkPoseFlexionLimit("leftFoot"));
  const hipRange: number = humanTrunkPoseFlexionLimit("leftUpperLeg");
  const shankTilt: number = dorsiflexion + heel;
  const thighTilt: number = knee - shankTilt;
  if (thighTilt >= hipRange)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: field,
      value: knee,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: hipRange + shankTilt,
        unit: "degrees",
        open: "maximum",
      },
      reason: `a knee flexion of ${knee} degrees needs ${thighTilt.toFixed(0)} degrees of hip flexion before the trunk inclines, past the ${hipRange} degree range; with ${heel === 0 ? "flat heels" : "these heels"} the knee flexion must stay under ${(hipRange + shankTilt).toFixed(0)} degrees`,
      fix: `crouch less deep${heel === 0 ? ", or raise the heels" : ""}`,
    });
  return { dorsiflexion, shankTilt, thighTilt, hipRange };
}
