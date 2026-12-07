import type { IJoints } from "./IJoints";
import { STAND_ELBOW } from "../../jump/STAND_ELBOW";

/**
 * The relaxed arms' joints at a shoulder abduction: the hands' relaxed shape,
 * the abduction and the standing elbow.
 */
export function prepareHanging(
  left: IJoints,
  right: IJoints,
): (abduction: number) => IJoints {
  return (abduction: number): IJoints => ({
    ...left,
    leftUpperArm: [0, abduction, 0],
    leftLowerArm: [STAND_ELBOW, 0, 0],
    ...right,
    rightUpperArm: [0, abduction, 0],
    rightLowerArm: [STAND_ELBOW, 0, 0],
  });
}
