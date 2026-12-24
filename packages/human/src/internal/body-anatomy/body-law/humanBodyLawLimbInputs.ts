import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanLegConstruction,
} from "@automovie/interface";

import { humanArmConstructionExpected } from "../../arm/arm-construction/humanArmConstructionExpected";
import { humanLegCrotchHeightOf } from "../../leg/leg-crotch-height/humanLegCrotchHeightOf";
import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";
import { humanBodyLawFeet } from "./humanBodyLawFeet";
import { humanBodyLawTapes } from "./humanBodyLawTapes";

/** Resolve limb dimensions from the same observations as the standing body. */
export function humanBodyLawLimbInputs(
  definition: IHumanBodyDefinition,
): IAutoMovieHumanBodyLaw.ILimbInputs {
  const { params, measures } = definition;
  const legs: IAutoMovieHumanLegConstruction.IInputs = humanBodyLawTapes(
    measures,
  );
  const feet: IAutoMovieHumanFootConstruction.IInputs = humanBodyLawFeet(
    definition,
    legs,
  );
  const hands: IAutoMovieHumanExtremityDimensions["hands"] = params.extremities?.hands;
  const left: IAutoMovieHumanHandMeasures = hands === undefined
    ? humanArmConstructionExpected(
        measures.stature,
        measures.handCircumference,
        measures.sex,
        legs.scale,
      )
    : dimensions(hands.left);
  return {
    stature: measures.stature,
    legs,
    arms: {
      upper: measures.upperArmLength * legs.scale,
      lower: measures.forearmLength * legs.scale,
      bicep: measures.upperArmCircumference * legs.scale,
      bideltoid: measures.bideltoidBreadth * legs.scale,
      elbow: measures.elbowCircumference * legs.scale,
      forearm: measures.forearmCircumference * legs.scale,
      wrist: measures.wristCircumference * legs.scale,
      circumference: measures.handCircumference * legs.scale,
      sex: legs.sex,
      left,
      right: hands === undefined ? { ...left } : dimensions(hands.right),
      scale: legs.scale,
    },
    feet,
    // ISO 8559-1 5.7.6 defines inseam relative to the outer ankle. The
    // bilateral mean retains the shared standing calibration for unequal sides.
    crotch: humanLegCrotchHeightOf({
      inseam: measures.inseam * legs.scale,
      ankleHeight: (feet.left.ankle + feet.right.ankle) / 2,
    }),
  };

  /** Convert one hand to calibration millimetres independently of the other. */
  function dimensions(
    given: NonNullable<IAutoMovieHumanExtremityDimensions["hands"]>["left"],
  ): IAutoMovieHumanHandMeasures {
    return {
      length: given.handLength * legs.scale,
      palm: given.palmLength * legs.scale,
      breadth: given.handBreadth * legs.scale,
      thumb: given.thumbLength * legs.scale,
      ...(given.indexFingerLength !== undefined && { index: given.indexFingerLength * legs.scale }),
      ...(given.ringFingerLength !== undefined && { ring: given.ringFingerLength * legs.scale }),
      ...(given.littleFingerLength !== undefined && { little: given.littleFingerLength * legs.scale }),
    };
  }
}
