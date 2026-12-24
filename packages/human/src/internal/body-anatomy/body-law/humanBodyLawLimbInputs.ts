import { humanLegCrotchHeightOf } from "../../leg/leg-crotch-height/humanLegCrotchHeightOf";
import { humanLegHeightsOf } from "../../leg/leg-heights/humanLegHeightsOf";
import type { IHumanBodyLaw } from "../IHumanBodyLaw";
import type { IHumanFootFrame } from "../IHumanFootFrame";
import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";

/** Resolve limb dimensions from the same observations as the standing body. */
export function humanBodyLawLimbInputs(
  definition: IHumanBodyDefinition,
): IHumanBodyLaw.ILimbInputs {
  const { measures, mass } = definition;
  const left: IHumanFootFrame.IDimensions = definition.foot("left");
  const right: IHumanFootFrame.IDimensions = definition.foot("right");
  // ISO 8559-1 5.7.6 defines inseam relative to the outer ankle. One crotch
  // stands over both feet, so it takes the mean of the two ankles.
  const crotch: number = humanLegCrotchHeightOf({
    inseam: measures.inseam,
    ankleHeight: (left.ankle + right.ankle) / 2,
  });
  return {
    stature: measures.stature,
    arms: {
      upper: measures.upperArmLength,
      lower: measures.forearmLength,
      left: definition.hand("left"),
      right: definition.hand("right"),
    },
    feet: { left, right },
    crotch,
    legs: humanLegHeightsOf({
      sex: measures.sex,
      stature: measures.stature,
      mass,
      crotch,
      midpatella: measures.midpatellaHeight,
    }),
  };
}
