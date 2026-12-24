import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { PILLOW_REFERENCE } from "./PILLOW_REFERENCE";
import { PILLOW_UNITS } from "./PILLOW_UNITS";

/** The dimensions of a pillow, each its kind's where the author states none. */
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
  return withReference<Dimension>(
    {
      family: "pillow",
      units: PILLOW_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed,
      limits: authoredLimits<Dimension>(PILLOW_UNITS, {
        width: "The width of the pillow across X.",
        length: "The depth of the pillow along Z.",
        thickness: "The thickness of the stuffed middle.",
        seam: "The height of the side seam.",
        mass: "The mass of the pillow with its filling.",
      }),
      constraints: [
        {
          terms: { thickness: 1, seam: -1 },
          minimum: 0,
          reason: "The faces swell out from the seam at the sides.",
        },
      ],
      choices: {
        kind: { value: kind, options: { bed: {}, throwCushion: {} } },
      },
    },
    PILLOW_REFERENCE[kind],
  );
}

type Dimension = AutoMovieArchetypePillow.Dimension;
