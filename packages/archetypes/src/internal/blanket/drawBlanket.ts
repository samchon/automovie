import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { scaled } from "../authored-measures/scaled";
import { BLANKET_UNITS } from "./BLANKET_UNITS";

type Dimension = AutoMovieArchetypeBlanket.Dimension;

const LIMITS = {
  ...authoredLimits<Dimension>(BLANKET_UNITS, {
    width: "The width of the blanket across X.",
    length: "The length of the blanket along Z.",
    thickness: "The lofted thickness of the textile.",
    arealMass: "The mass per square metre of the blanket.",
  }),
  fold: {
    minimum: 0,
    maximum: "length",
    open: "both",
    unit: "m",
    source: "A fold runs across the blanket between its two edges.",
  },
} as const;

/** The dimensions of the blanket family. */
export function drawBlanket(
  params: AutoMovieArchetypeBlanket.IParams,
  build: AutoMovieArchetypeBlanket.IBuild,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const {
    location: _location,
    id: _id,
    build: _build,
    color: _color,
    sheet: _sheet,
    kind,
    ...fixed
  } = params;
  const rims = scaled<never>(-2, build.flat);
  return {
    family: "blanket",
    units: BLANKET_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    // The solid panel supplies the rim for both stiff and yielding blankets.
    constraints: [
      {
        terms: { width: 1, thickness: rims },
        minimum: 0,
        reason: "The textile lies flat between its two sides.",
      },
      {
        terms: { length: 1, thickness: rims },
        minimum: 0,
        reason: "The textile lies flat between its two ends.",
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
