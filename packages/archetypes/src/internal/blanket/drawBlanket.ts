import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import { authoredLimits } from "../authored-measures/authoredLimits";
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
  return {
    family: "blanket",
    units: BLANKET_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    // Both rows bound the solid panel's rim; a sheet of cloth has none.
    constraints: [
      {
        terms: { width: 1, thickness: -4 * build.flat },
        minimum: 0,
        reason: "The drape's half width lies on the flat of the textile.",
      },
      {
        terms: { length: 1, thickness: -4 * build.flat },
        minimum: 0,
        reason: "The drape's half length lies on the flat of the textile.",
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
