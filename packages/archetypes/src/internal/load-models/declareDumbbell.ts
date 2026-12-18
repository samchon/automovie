import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeDensity } from "../../core/AutoMovieArchetypeDensity";
import type { AutoMovieArchetypeDumbbell } from "../../gym/AutoMovieArchetypeDumbbell";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { DUMBBELL_SQUAT } from "./DUMBBELL_SQUAT";

/**
 * A short handle with a head at each end.
 *
 * Each head is a cylinder `DUMBBELL_SQUAT` radii thick, never thinner than the
 * handle, whose radius the compiler solves so that the two heads and the handle
 * weigh the stated mass: the handle is weighed first, in steel, and the heads
 * share the rest.
 */
export function declareDumbbell(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDumbbell.Dimension,
    { kind: AutoMovieArchetypeDumbbell.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDumbbell.Affordance,
  AutoMovieArchetypeDumbbell.Dimension
> {
  const { handle, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDumbbell.Dimension, number>
  >;
  const slim: number = sumArchetypeTerms([0.5, diameter]);
  return {
    id,
    name: "dumbbell",
    dimensions,
    parts: [
      {
        id: "handle",
        color: "#b8bcc2",
        shape: {
          type: "strut",
          radius: slim,
          from: {
            part: null,
            offset: { x: sumArchetypeTerms([-0.5, handle]) },
          },
          to: { part: null, offset: { x: sumArchetypeTerms([0.5, handle]) } },
        },
      },
      ...([
        { name: "left", side: 1 },
        { name: "right", side: -1 },
      ] as const).map(
        ({ name, side }): IAutoMovieModelElement => ({
          id: `head-${name}`,
          color: "#2c2f33",
          shape: {
            type: "strut",
            radius: {
              after: ["handle"],
              density: AutoMovieArchetypeDensity.STEEL,
              minimum: slim,
            },
            length: { radii: DUMBBELL_SQUAT },
            // The head stands on the handle's end and runs away from its middle.
            from: {
              part: null,
              offset: { x: sumArchetypeTerms([0.5 * side, handle]) },
            },
            to: {
              part: null,
              offset: { x: sumArchetypeTerms([side, handle]) },
            },
          },
        }),
      ),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
        grip: "power",
        aperture: diameter,
        length: handle,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
