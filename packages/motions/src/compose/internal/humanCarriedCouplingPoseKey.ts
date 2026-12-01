import type { IAutoMovieMotionHumanCarried, IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * The carry's key posture of the borne body at the origin: the row's heading
 * and tip, and its leg angles or the fitted ones.
 * Parameter row: The carry's row.
 * Parameter legs: Both legs' hip flexion, knee flexion and hip abduction,
 * degrees; the row's when absent.
 * Returns: The posture.
 */
export function humanCarriedCouplingPoseKey(
  row: IAutoMovieMotionHumanCarried.IRow,
  legs: readonly [number, number, number] = row.legs,
): IAutoMovieMotionHumanPosture {
  const [hip, knee, apart]: readonly [number, number, number] = legs;
  return {
    root: { x: 0, y: 0, z: 0 },
    yaw: row.turn,
    pitch: row.pitch,
    roll: 0,
    joints: {
      leftUpperLeg: [hip, apart, 0],
      rightUpperLeg: [hip, apart, 0],
      leftLowerLeg: [knee, 0, 0],
      rightLowerLeg: [knee, 0, 0],
      ...arm("left", row.arms?.[0] ?? null),
      ...arm("right", row.arms?.[1] ?? null),
    },
    limbs: {},
  };
}

/*
 * An arm's key joints: the shoulder flexed and abducted and the elbow flexed,
 * or none for an arm hanging at clinical zero.
 */
function arm(
  side: "left" | "right",
  angles: readonly [number, number, number] | null,
): IAutoMovieMotionHumanPosture["joints"] {
  if (angles === null) return {};
  const [flexion, abduction, elbow] = angles;
  return {
    [`${side}UpperArm`]: [flexion, abduction, 0],
    [`${side}LowerArm`]: [elbow, 0, 0],
  };
}
