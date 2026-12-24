import type { IAutoMovieHumanDentition } from "@automovie/interface";

import type { IHumanParameterLayout } from "./IHumanParameterLayout";

const CROWN: IHumanParameterLayout<IAutoMovieHumanDentition.IQuadrant>["canine"] = {
  type: "group",
  optional: true,
  fields: {
    width: { type: "measure", sign: "positive", optional: true },
    depth: { type: "measure", sign: "positive", optional: true },
    height: { type: "measure", sign: "positive", optional: true },
    neck: { type: "measure", sign: "positive", optional: true },
  },
};
const QUADRANT: IHumanParameterLayout<IAutoMovieHumanDentition>["upper"] = {
  type: "group",
  optional: true,
  fields: {
    centralIncisor: CROWN,
    lateralIncisor: CROWN,
    canine: CROWN,
    firstPremolar: CROWN,
    secondPremolar: CROWN,
    firstMolar: CROWN,
    secondMolar: CROWN,
  },
};

/** Fields of the teeth. */
export const HUMAN_PARAMETER_DENTITION: IHumanParameterLayout<IAutoMovieHumanDentition> = {
  incisorDisplay: { type: "measure", sign: "signed", optional: true },
  overbite: { type: "measure", sign: "signed", optional: true },
  overjet: { type: "measure", sign: "signed", optional: true },
  intermolarWidth: { type: "measure", sign: "positive", optional: true },
  palatalIndex: { type: "measure", sign: "positive", unit: "ratio", optional: true },
  occlusalCant: { type: "range", min: -90, max: 90, unit: "degree", optional: true },
  upperLipThickness: { type: "measure", sign: "positive", optional: true },
  upper: QUADRANT,
  lower: QUADRANT,
};
