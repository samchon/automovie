import type {
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * The carry's key posture of the borne body at the origin: the row's heading
 * and tip, and its leg angles or the fitted ones.
 * Parameter row: The carry's row.
 * Returns: The reader of the posture from both legs' hip flexion, knee flexion
 * and hip abduction, degrees; the row's when absent.
 */
export function prepareHumanCarriedCouplingPoseKey(
  row: IAutoMovieMotionHumanCarried.IRow,
): (legs?: readonly [number, number, number]) => IAutoMovieMotionHumanPosture {
  // An arm's key joints: the shoulder flexed and abducted and the elbow
  // flexed, or none for an arm hanging at clinical zero.
  const left: readonly [number, number, number] | null = row.arms?.[0] ?? null;
  const right: readonly [number, number, number] | null = row.arms?.[1] ?? null;
  const arms: IAutoMovieMotionHumanPosture["joints"] = {
    ...(left === null
      ? {}
      : {
          leftUpperArm: [left[0], left[1], 0],
          leftLowerArm: [left[2], 0, 0],
        }),
    ...(right === null
      ? {}
      : {
          rightUpperArm: [right[0], right[1], 0],
          rightLowerArm: [right[2], 0, 0],
        }),
  };
  return (
    legs: readonly [number, number, number] = row.legs,
  ): IAutoMovieMotionHumanPosture => {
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
        ...arms,
      },
      limbs: {},
    };
  };
}
