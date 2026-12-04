import type { IAutoMovieHumanBodyLaw, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters, IAutoMovieHumanTrunkInputs } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { AutoMovieHumanBodyAnatomy } from "../../../generation/AutoMovieHumanBodyAnatomy";

export function trunkInputs(
  params: IAutoMovieHumanParameters,
  inputs: IAutoMovieHumanBodyLaw.ILimbInputs["legs"],
): IAutoMovieHumanTrunkInputs {
  const anatomy: IAutoMovieHumanBodyMeasures =
    AutoMovieHumanBodyAnatomy.resolve(params);
  return {
    hip: inputs.hip,
    highHip: anatomy.highHipCircumference * inputs.scale,
    waist: anatomy.waistCircumference * inputs.scale,
    underbust: anatomy.underbustCircumference * inputs.scale,
    chest: anatomy.chestCircumference * inputs.scale,
    bustSpan: anatomy.bustPointWidth * inputs.scale,
    neckBase: anatomy.neckBaseCircumference * inputs.scale,
    acrossShoulder: anatomy.acrossBackShoulderWidth * inputs.scale,
    bicep: anatomy.upperArmCircumference * inputs.scale,
    neckToWaist: anatomy.backNeckToWaist * inputs.scale,
    shoulderToApex: anatomy.sideNeckToBustPoint * inputs.scale,
    upperArm: anatomy.upperArmLength * inputs.scale,
    biacromial: anatomy.biacromialBreadth * inputs.scale,
    acromion: anatomy.acromialHeight * inputs.scale,
    cervicale: anatomy.cervicaleHeight * inputs.scale,
    axilla: anatomy.axillaHeight * inputs.scale,
    female: anatomy.sex === AutoMovieHumanSex.Female,
    sex: inputs.sex,
    fat: inputs.fat,
    muscularity: inputs.muscularity,
    scale: inputs.scale,
  };
}
