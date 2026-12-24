import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { PILLOW_UNITS } from "./PILLOW_UNITS";

type Dimension = AutoMovieArchetypePillow.Dimension;

const LIMITS = authoredLimits<Dimension>(PILLOW_UNITS, {
  width: "The width of the pillow across X.",
  length: "The depth of the pillow along Z.",
  thickness: "The thickness of the stuffed middle.",
  seam: "The height of the side seam.",
  mass: "The mass of the pillow with its filling.",
});

/** The dimensions of the pillow family. */
export function drawPillow(
  params: AutoMovieArchetypePillow.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const {
    location: _location,
    id: _id,
    squeeze: _squeeze,
    build: _build,
    kind,
    ...fixed
  } = params;
  return {
    family: "pillow",
    units: PILLOW_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    constraints: [
      {
        terms: { thickness: 1, seam: -1 },
        minimum: 0,
        reason: "The faces swell out from the seam at the sides.",
      },
    ],
    choices: {
      kind: {
        value: kind,
        options: { bed: { limits: LIMITS }, throwCushion: { limits: LIMITS } },
      },
    },
  };
}
