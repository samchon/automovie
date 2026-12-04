import type { IAutoMovieHumanBodyLaw, IAutoMovieHumanBodyMeasures, IAutoMovieHumanExtremityDimensions, IAutoMovieHumanHandMeasures, IAutoMovieHumanLegConstruction, IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieHumanArmConstruction } from "../../../generation/AutoMovieHumanArmConstruction";
import { AutoMovieHumanBodyAnatomy } from "../../../generation/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanFootConstruction } from "../../../generation/AutoMovieHumanFootConstruction";
import { AutoMovieHumanLegCrotchHeight } from "../../../generation/AutoMovieHumanLegCrotchHeight";

import { statureOf } from "./statureOf";
import { tapes } from "./tapes";
import { feet } from "./feet";

export function limbInputs(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodyLaw.ILimbInputs {
  const stature: number = statureOf(params);
  const legs: IAutoMovieHumanLegConstruction.IInputs = tapes(params, stature);
  return {
    stature,
    legs,
    arms: arms(params, legs.scale, legs.sex),
    feet: feet(params, legs),
    crotch: crotch(params, legs),
  };
}

/*
 * Height of the crotch by the inseam's definition (ISO 8559-1 5.7.6),
 * calibration mm.
 */
function crotch(
  params: IAutoMovieHumanParameters,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
): number {
  const feet: NonNullable<IAutoMovieHumanParameters["extremities"]>["feet"] =
    params.extremities?.feet;
  const expected: number = AutoMovieHumanFootConstruction.expected(
    statureOf(params),
    inputs.sex,
    inputs.scale,
  ).ankle;
  return AutoMovieHumanLegCrotchHeight.of({
    inseam: AutoMovieHumanBodyAnatomy.resolve(params).inseam * inputs.scale,
    ankleHeight:
      feet === undefined
        ? expected
        : ((feet.left.ankleHeight + feet.right.ankleHeight) / 2) * inputs.scale,
  });
}

/*
 * One hand's given measures, or none.
 */
type HandGiven = IAutoMovieHumanExtremityDimensions["hands"] extends infer P
  ? P extends { left: infer H }
    ? H | undefined
    : never
  : never;

/*
 * The person's arm lengths, tapes and hand measures in calibration millimetres.
 * A side without measures takes what the body expects.
 */
function arms(
  params: IAutoMovieHumanParameters,
  scale: number,
  sex: number,
): IAutoMovieHumanBodyLaw.ILimbInputs["arms"] {
  const measures: IAutoMovieHumanBodyMeasures =
    AutoMovieHumanBodyAnatomy.resolve(params);
  const expected: IAutoMovieHumanHandMeasures =
    AutoMovieHumanArmConstruction.expected(
      statureOf(params),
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
