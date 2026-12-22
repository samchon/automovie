import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";
import { PILLOW_UNITS } from "./PILLOW_UNITS";

type Dimension = AutoMovieArchetypePillow.Dimension;

const LIMITS: IAutoMovieModelOption<Dimension>["limits"] = {
  width: { required: true, unit: "m", minimum: 0, maximum: null, open: "minimum", source: "Authored: the pillow width across X." },
  length: { required: true, unit: "m", minimum: 0, maximum: null, open: "minimum", source: "Authored: the pillow depth along Z." },
  thickness: { required: true, unit: "m", minimum: 0, maximum: null, open: "minimum", source: "Authored: the swollen thickness at the middle." },
  seam: { required: true, unit: "m", minimum: 0, maximum: "thickness", open: "both", source: "Authored: the height of the side seam." },
  mass: { required: true, unit: "kg", minimum: 0, maximum: null, open: "minimum", source: "Authored: the pillow mass with its filling." },
};

/** The dimensions of the pillow family. */
export function drawPillow(
  params: AutoMovieArchetypePillow.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { location: _location, id: _id, kind, ...fixed } = params;
  return {
    family: "pillow",
    units: PILLOW_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    constraints: [
      {
        terms: { thickness: 1, seam: -4 },
        minimum: 0,
        reason: "The faces swell out from the seam at the edges.",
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
