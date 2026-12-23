import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import { TENT_DRAWING } from "./TENT_DRAWING";
import { TENT_UNHCR } from "./TENT_UNHCR";

/** A drawn size within the specification's tolerance of 3 % either way. */
const drawn = (size: number): IAutoMovieModelBand =>
  AutoMovieArchetypeBand.metres(0.97 * size, 1.03 * size, TENT_DRAWING);

/** The band of each free dimension, by kind. */
export const TENT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeTent.Kind,
    Readonly<Record<AutoMovieArchetypeTent.Dimension, IAutoMovieModelBand>>
  >
> = {
  reliefFamily: {
    width: drawn(4),
    ridge: drawn(4),
    centre: drawn(2.2),
    wall: drawn(1.25),
    base: drawn(6.6),
    endWidth: drawn(1.4),
    door: drawn(1.4),
    doorWidth: drawn(1.3),
    cabinWidth: drawn(3.8),
    cabinLength: drawn(3.95),
    cabinCentre: drawn(2.1),
    cabinWall: drawn(1.15),
    innerWidth: drawn(1),
    innerHeight: AutoMovieArchetypeBand.metres(
      0.97 * 1.75,
      1.75,
      `${TENT_DRAWING}; the upper half of the tolerance is left out, where the doorway would cut the inner roof of a tent at its least height`,
    ),
    canvas: AutoMovieArchetypeBand.metres(
      0.0005,
      0.001,
      "Authored thickness of one layer of tent canvas; the specification states 275 to 350 g a square metre and no thickness",
      true,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 49, 53, TENT_UNHCR),
  },
};
