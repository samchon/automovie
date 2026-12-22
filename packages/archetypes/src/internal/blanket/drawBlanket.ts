import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { BLANKET_UNITS } from "./BLANKET_UNITS";

type Dimension = AutoMovieArchetypeBlanket.Dimension;

const LIMITS = authoredLimits<Dimension>(BLANKET_UNITS, {
  width: "The width of the blanket across X.",
  length: "The length of the blanket along Z.",
  thickness: "The lofted thickness of the textile.",
  arealMass: "The mass per square metre of the blanket.",
});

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
        terms: { width: 1, thickness: -4 },
        minimum: 0,
        reason: "The drape's half width lies on the flat of the textile.",
      },
      {
        terms: { length: 1, thickness: -5 },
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
