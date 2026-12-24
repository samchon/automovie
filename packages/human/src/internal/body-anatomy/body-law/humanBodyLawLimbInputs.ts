import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanLegConstruction,
} from "@automovie/interface";

import { humanLegCrotchHeightOf } from "../../leg/leg-crotch-height/humanLegCrotchHeightOf";
import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";
import { humanBodyLawFeet } from "./humanBodyLawFeet";
import { humanBodyLawTapes } from "./humanBodyLawTapes";

/** Resolve limb dimensions from the same observations as the standing body. */
export function humanBodyLawLimbInputs(
  definition: IHumanBodyDefinition,
): IAutoMovieHumanBodyLaw.ILimbInputs {
  const { measures } = definition;
  const legs: IAutoMovieHumanLegConstruction.IInputs = humanBodyLawTapes(
    measures,
  );
  const feet: IAutoMovieHumanFootConstruction.IInputs = humanBodyLawFeet(
    definition,
    legs,
  );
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
      left: definition.hand("left"),
      right: definition.hand("right"),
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
}
