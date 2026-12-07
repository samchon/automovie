import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanArmConstructionExpected } from "../../arm/arm-construction/humanArmConstructionExpected";
import { humanFootConstructionExpected } from "../../foot/foot-construction/humanFootConstructionExpected";
import { humanLegCrotchHeightOf } from "../../leg/leg-crotch-height/humanLegCrotchHeightOf";
import { humanBodyAnatomyResolve } from "../body-anatomy/humanBodyAnatomyResolve";
import { humanBodyLawFeet } from "./humanBodyLawFeet";
import { humanBodyLawStatureOf } from "./humanBodyLawStatureOf";
import { humanBodyLawTapes } from "./humanBodyLawTapes";

/**
 * Resolve the exact production limb inputs without generating a body. This
 * lets source-curve checks read the same identity/units as calibration.
 *
 * @evidence contracts/common.md#principled-implementation Uses the same anatomy resolver and input conversion functions as calibrate; no generated geometry is queried.
 * @evidence contracts/common.md#clear-and-simple-design One record exposes the actual pre-skin definitions to production and curve inspection.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Supplied bilateral dimensions retain their own side and units without fixture overrides.
 * @evidence contracts/common.md#meaningful-documentation Separates input resolution from construction and states calibration units.
 * @evidence contracts/performance.md#efficient-algorithms Resolves fixed-size records without lofting any part or realizing a skin.
 * @evidence contracts/performance.md#reuse-equivalent-work Calibrate consumes this exact record instead of repeating a parallel input definition.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns owned input records and retains no person or generated object.
 */
export function humanBodyLawLimbInputs(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodyLaw.ILimbInputs {
  const stature: number = humanBodyLawStatureOf(params);
  const legs: IAutoMovieHumanLegConstruction.IInputs = humanBodyLawTapes(
    params,
    stature,
  );
  return {
    stature,
    legs,
    arms: arms(params, legs.scale, legs.sex),
    feet: humanBodyLawFeet(params, legs),
    crotch: crotch(params, legs),
  };
}

/**
 * Height of the crotch by the inseam's definition (ISO 8559-1 5.7.6),
 * calibration mm.
 */
function crotch(
  params: IAutoMovieHumanParameters,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
): number {
  const feet: NonNullable<IAutoMovieHumanParameters["extremities"]>["feet"] =
    params.extremities?.feet;
  const expected: number = humanFootConstructionExpected(
    humanBodyLawStatureOf(params),
    inputs.sex,
    inputs.scale,
  ).ankle;
  return humanLegCrotchHeightOf({
    inseam: humanBodyAnatomyResolve(params).inseam * inputs.scale,
    ankleHeight:
      feet === undefined
        ? expected
        : ((feet.left.ankleHeight + feet.right.ankleHeight) / 2) * inputs.scale,
  });
}

/**
 * One hand's given measures, or none.
 */
type HandGiven = IAutoMovieHumanExtremityDimensions["hands"] extends infer P
  ? P extends { left: infer H }
    ? H | undefined
    : never
  : never;

/**
 * The person's arm lengths, tapes and hand measures in calibration millimetres.
 * A side without measures takes what the body expects.
 */
function arms(
  params: IAutoMovieHumanParameters,
  scale: number,
  sex: number,
): IAutoMovieHumanBodyLaw.ILimbInputs["arms"] {
  const measures: IAutoMovieHumanBodyMeasures =
    humanBodyAnatomyResolve(params);
  const expected: IAutoMovieHumanHandMeasures =
    humanArmConstructionExpected(
      humanBodyLawStatureOf(params),
      measures.handCircumference,
      scale,
    );
  function side(given: HandGiven): IAutoMovieHumanHandMeasures {
    return given === undefined
      ? expected
      : {
          length: given.handLength * scale,
          palm: given.palmLength * scale,
          breadth: given.handBreadth * scale,
          thumb: given.thumbLength * scale,
        };
  }
  return {
    upper: measures.upperArmLength * scale,
    lower: measures.forearmLength * scale,
    bicep: measures.upperArmCircumference * scale,
    bideltoid: measures.bideltoidBreadth * scale,
    elbow: measures.elbowCircumference * scale,
    forearm: measures.forearmCircumference * scale,
    wrist: measures.wristCircumference * scale,
    circumference: measures.handCircumference * scale,
    sex,
    left: side(params.extremities?.hands?.left),
    right: side(params.extremities?.hands?.right),
    scale,
  };
}
