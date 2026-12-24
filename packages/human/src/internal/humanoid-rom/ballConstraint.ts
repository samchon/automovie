import type { IHumanJointLimits } from "./IHumanJointLimits";
import type { IHumanAngleRange } from "./IHumanAngleRange";

/* Extend the clinical intervals with optional rest-relative swing and twist limits. */
export function ballConstraint(
  flexion: IHumanAngleRange | null,
  abduction: IHumanAngleRange | null,
  twist: IHumanAngleRange | null,
  swingDeg: number,
  turn?: IHumanAngleRange,
  reach?: number,
): IHumanJointLimits {
  return {
    flexion,
    abduction,
    twist,
    swingDeg,
    ...(turn === undefined
      ? {}
      : {
          swingTwist: {
            twist: turn,
            ...(reach === undefined ? {} : { reach }),
          },
        }),
  };
}
