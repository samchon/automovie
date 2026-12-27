import type { IHumanLegHeights } from "../../leg/IHumanLegHeights";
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
  // ISO 8559-1 5.7.6 defines inseam relative to the outer ankle. One trunk
  // stands over both feet, so a crotch takes the mean of the two ankles.
  function crotch(inseam: number): number {
    return humanLegCrotchHeightOf({
      inseam,
      ankleHeight: (left.ankle + right.ankle) / 2,
    });
  }
  function landmarks(side: "left" | "right"): IHumanLegHeights.ILandmarks {
    const { inseam, midpatellaHeight }: ReturnType<IHumanBodyDefinition["leg"]> = definition.leg(
      side,
    );
    return { crotch: crotch(inseam), midpatella: midpatellaHeight };
  }
  const [leftArm, rightArm] = [definition.arm("left"), definition.arm("right")];
  return {
    arms: {
      upper: { left: leftArm.upperArmLength, right: rightArm.upperArmLength },
      lower: { left: leftArm.forearmLength, right: rightArm.forearmLength },
      left: definition.hand("left"),
      right: definition.hand("right"),
    },
    feet: { left, right },
    crotch: crotch(measures.inseam),
    legs: humanLegHeightsOf({
      sex: measures.sex,
      stature: measures.stature,
      mass,
      legs: { left: landmarks("left"), right: landmarks("right") },
    }),
  };
}
