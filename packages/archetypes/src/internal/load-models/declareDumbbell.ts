import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeDensity } from "../../core/AutoMovieArchetypeDensity";
import type { AutoMovieArchetypeDumbbell } from "../../gym/AutoMovieArchetypeDumbbell";
import { DUMBBELL_SQUAT } from "./DUMBBELL_SQUAT";

/**
 * A short handle with a head at each end.
 *
 * Each head is a cylinder `DUMBBELL_SQUAT` radii thick whose steel weighs half
 * of what the handle leaves of the mass, and never thinner than the handle.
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
  const slim: number = diameter / 2;
  const steel: number = AutoMovieArchetypeDensity.STEEL * Math.PI;
  const head: number = Math.max(0, mass - steel * slim * slim * handle) / 2;
  const radius: number = Math.max(
    slim,
    Math.cbrt(head / (steel * DUMBBELL_SQUAT)),
  );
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
          from: { part: null, offset: { x: -handle / 2 } },
          to: { part: null, offset: { x: handle / 2 } },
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
            radius,
            from: { part: null, offset: { x: (side * handle) / 2 } },
            to: {
              part: null,
              offset: { x: side * (handle / 2 + DUMBBELL_SQUAT * radius) },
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
