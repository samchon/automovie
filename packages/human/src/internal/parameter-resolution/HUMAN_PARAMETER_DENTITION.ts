import type {
  IAutoMovieHumanDentition,
  IAutoMovieHumanError,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_LOWER } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_LOWER";
import { HUMAN_MOUTH_PRIOR_UPPER } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_UPPER";
import type { IHumanParameterLayout } from "./IHumanParameterLayout";
import { copyHumanParameterForm } from "./copyHumanParameterForm";

const CROWN: IHumanParameterLayout<IAutoMovieHumanDentition.IQuadrant>["canine"] = {
  type: "group",
  optional: true,
  fields: {
    width: { type: "measure", sign: "positive", optional: true },
    depth: { type: "measure", sign: "positive", optional: true },
    height: { type: "measure", sign: "positive", optional: true },
    neck: { type: "measure", sign: "positive", optional: true },
    turn: { type: "range", min: -180, max: 180, unit: "degree", optional: true },
    wear: { type: "measure", sign: "unsigned", optional: true },
    recession: { type: "measure", sign: "unsigned", optional: true },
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

const SIDE: IHumanParameterLayout<IAutoMovieHumanDentition>["left"] = {
  type: "group",
  optional: true,
  fields: { upper: QUADRANT, lower: QUADRANT },
};
/** Every tooth of a mouth by its full name. */
const TEETH: readonly string[] = [
  ...HUMAN_MOUTH_PRIOR_UPPER.map(({ name }) => ["upper", name]),
  ...HUMAN_MOUTH_PRIOR_LOWER.map(({ name }) => ["lower", name]),
].flatMap(([jaw, name]): string[] => [`${jaw}.right.${name}`, `${jaw}.left.${name}`]);

/** Fields of the teeth. */
export const HUMAN_PARAMETER_DENTITION: IHumanParameterLayout<IAutoMovieHumanDentition> = {
  set: {
    type: "choice",
    values: { permanent: true, deciduous: true },
    optional: true,
  },
  incisorDisplay: { type: "measure", sign: "signed", optional: true },
  overbite: { type: "measure", sign: "signed", optional: true },
  overjet: { type: "measure", sign: "signed", optional: true },
  intermolarWidth: { type: "measure", sign: "positive", optional: true },
  palatalIndex: {
    type: "measure",
    sign: "positive",
    unit: "ratio",
    optional: true,
  },
  occlusalCant: {
    type: "range",
    min: -90,
    max: 90,
    unit: "degree",
    optional: true,
  },
  upperLipThickness: { type: "measure", sign: "positive", optional: true },
  upper: QUADRANT,
  lower: QUADRANT,
  left: SIDE,
  right: SIDE,
  missing: {
    type: "record",
    optional: true,
    read: (
      input: unknown,
      path: string,
      errors: IAutoMovieHumanError[],
    ): unknown =>
      copyHumanParameterForm(input, { list: TEETH }, path, errors),
  },
  gum: {
    type: "group",
    optional: true,
    fields: {
      thickness: { type: "measure", sign: "positive", optional: true },
      papilla: {
        type: "measure",
        sign: "unsigned",
        unit: "ratio",
        optional: true,
      },
    },
  },
};
