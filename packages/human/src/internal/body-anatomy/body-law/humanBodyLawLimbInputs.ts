import { humanLegCrotchHeightOf } from "../../leg/leg-crotch-height/humanLegCrotchHeightOf";
import type { IHumanBodyLaw } from "../IHumanBodyLaw";
import type { IHumanFootFrame } from "../IHumanFootFrame";
import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";

/** Resolve limb dimensions from the same observations as the standing body. */
export function humanBodyLawLimbInputs(
  definition: IHumanBodyDefinition,
): IHumanBodyLaw.ILimbInputs {
  const { measures } = definition;
  const left: IHumanFootFrame.IDimensions = definition.foot("left");
  const right: IHumanFootFrame.IDimensions = definition.foot("right");
  return {
    stature: measures.stature,
    arms: {
      upper: measures.upperArmLength,
      lower: measures.forearmLength,
      left: definition.hand("left"),
      right: definition.hand("right"),
    },
    feet: { left, right },
    // ISO 8559-1 5.7.6 defines inseam relative to the outer ankle. One crotch
    // stands over both feet, so it takes the mean of the two ankles.
    crotch: humanLegCrotchHeightOf({
      inseam: measures.inseam,
      ankleHeight: (left.ankle + right.ankle) / 2,
    }),
  };
}
