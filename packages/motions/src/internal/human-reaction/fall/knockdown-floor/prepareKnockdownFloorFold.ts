import { ANGLES } from "./ANGLES";
import type { IKnockdownFloorFit } from "./IKnockdownFloorFit";
import type { IKnockdownFloorFold } from "./IKnockdownFloorFold";

/**
 * Prepare the existing fold at shares of sitting and rolling back.
 *
 * @param fitted This body's fitted angles, degrees.
 * @returns The trunk pitch and joint angles, degrees, for the sitting
 *   profile's `sit` and the rolling-back profile's `back` shares.
 */
export function prepareKnockdownFloorFold(
  fitted: IKnockdownFloorFit,
): (sit: number, back: number) => IKnockdownFloorFold {
  const lyingHip: number = 0.9 * ANGLES.lying;
  return (sit: number, back: number): IKnockdownFloorFold => {
    const seat: number = sit * (1 - back);
    const hip: number = ANGLES.hip * seat + lyingHip * back;
    const knee: number = fitted.knee * seat + ANGLES.lying * back;
    const arm: number = ANGLES.lift * (1 - back) + fitted.arm * back;
    const elbow: number = ANGLES.elbow * (1 - back) + fitted.elbow * back;
    return {
      pitch: -(ANGLES.recline * seat + 88 * back),
      joints: {
        neck: [ANGLES.neck * back, 0, 0],
        leftUpperLeg: [hip, 5, 0],
        rightUpperLeg: [hip, 5, 0],
        leftLowerLeg: [knee, 0, 0],
        rightLowerLeg: [knee, 0, 0],
        leftUpperArm: [arm, ANGLES.open, 0],
        rightUpperArm: [arm, ANGLES.open, 0],
        leftLowerArm: [elbow, 0, 0],
        rightLowerArm: [elbow, 0, 0],
      },
    };
  };
}
