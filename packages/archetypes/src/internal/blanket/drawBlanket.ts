import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import { BLANKET_UNITS } from "./BLANKET_UNITS";

type Dimension = AutoMovieArchetypeBlanket.Dimension;

const LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  width: { required: true, unit: "m", minimum: 0, maximum: null, open: "minimum", source: "Authored: the blanket width across X." },
  length: { required: true, unit: "m", minimum: 0, maximum: null, open: "minimum", source: "Authored: the blanket length along Z." },
  thickness: { required: true, unit: "m", minimum: 0, maximum: "width", open: "both", source: "Authored: the lofted thickness of the textile." },
  arealMass: { required: true, unit: "kg/m2", minimum: 0, maximum: null, open: "minimum", source: "Authored: the mass per square metre of the blanket." },
};

/** The dimensions of the blanket family. */
export function drawBlanket(
  params: AutoMovieArchetypeBlanket.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { location: _location, id: _id, kind, ...fixed } = params;
  return {
    family: "blanket",
    units: BLANKET_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    constraints: [
      {
        terms: { width: 1, thickness: -2 },
        minimum: 0,
        reason: "Both rounded side edges fit across the width.",
      },
      {
        terms: { length: 1, thickness: -4 },
        minimum: 0,
        reason: "The fold, a quarter length in, lies on the flat of the textile.",
      },
    ],
    choices: {
      kind: {
        value: kind,
        options: {
          throw: { limits: LIMITS },
          duvet: { limits: LIMITS },
          quilt: { limits: LIMITS },
        },
      },
    },
  };
}
