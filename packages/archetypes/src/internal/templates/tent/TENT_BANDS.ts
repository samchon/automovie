import type { IAutoMovieModelBand, IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeTent } from "../../../templates/nature/AutoMovieArchetypeTent";
import { TENT_DRAWING } from "./TENT_DRAWING";
import { TENT_UNHCR } from "./TENT_UNHCR";

/** A drawn size within the specification's tolerance of 3 % either way. */
const drawn = (size: number): IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>> => ({
  unit: "m",
  minimum: AutoMovieArchetypeMeasure.product<never>([0.97, size]),
  maximum: AutoMovieArchetypeMeasure.product<never>([1.03, size]),
  source: TENT_DRAWING,
});

/** The band of each size that UNHCR's drawing states, by kind. */
export const TENT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeTent.Kind,
    Readonly<
      Record<
        Exclude<AutoMovieArchetypeTent.Size, "canvas">,
        IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>
      >
    >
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
    innerHeight: {
      unit: "m",
      minimum: AutoMovieArchetypeMeasure.product<never>([0.97, 1.75]),
      maximum: 1.75,
      source: {
        ...TENT_DRAWING,
        reads: `${TENT_DRAWING.reads}; the upper half of the tolerance is left out, where the doorway would cut the inner roof of a tent at its least height`,
      },
    },
    mass: AutoMovieArchetypeDraw.band("kg", 49, 53, TENT_UNHCR),
  },
};
