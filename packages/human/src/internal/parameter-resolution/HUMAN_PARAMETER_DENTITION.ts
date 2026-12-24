import type { IAutoMovieHumanDentition } from "@automovie/interface";

import type { IHumanParameterLayout } from "./IHumanParameterLayout";

const CROWN: IHumanParameterLayout<IAutoMovieHumanDentition.IQuadrant>["canine"] = {
  type: "group",
  optional: true,
  fields: {
    width: { type: "range", min: 2, max: 20, optional: true },
    depth: { type: "range", min: 2, max: 20, optional: true },
    height: { type: "range", min: 2, max: 20, optional: true },
    neck: { type: "range", min: 1, max: 20, optional: true },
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
  incisorDisplay: { type: "range", min: -5, max: 12, optional: true },
  overbite: { type: "range", min: -8, max: 8, optional: true },
  overjet: { type: "range", min: -6, max: 12, optional: true },
  intermolarWidth: { type: "range", min: 30, max: 75, optional: true },
  palatalIndex: { type: "range", min: 0.15, max: 0.7, optional: true },
  occlusalCant: { type: "range", min: -5, max: 25, optional: true },
  upperLipThickness: { type: "range", min: 5, max: 25, optional: true },
  upper: QUADRANT,
  lower: QUADRANT,
};
