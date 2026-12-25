import type { IHumanJointLimits } from "./IHumanJointLimits";
import type { IHumanAngleRange } from "./IHumanAngleRange";

/* Collect the clinical axis limits of an anatomical joint. */
export function constraint(
  flexion: IHumanAngleRange | null,
  abduction: IHumanAngleRange | null,
  twist: IHumanAngleRange | null,
): IHumanJointLimits {
  return { flexion, abduction, twist };
}
