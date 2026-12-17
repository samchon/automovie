import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeKettlebell } from "../../gym/AutoMovieArchetypeKettlebell";
import { KETTLEBELL_WINDOW } from "./KETTLEBELL_WINDOW";

/** A round body with a level handle on two horns over its top. */
export function declareKettlebell(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeKettlebell.Dimension,
    { kind: AutoMovieArchetypeKettlebell.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKettlebell.Affordance,
  AutoMovieArchetypeKettlebell.Dimension
> {
  const { height, diameter, handleDiameter, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeKettlebell.Dimension, number>
    >;
  const slim: number = handleDiameter / 2;
  const top: number = height - slim;
  const half: number = KETTLEBELL_WINDOW / 2 + slim;
  return {
    id,
    name: "kettlebell",
    dimensions,
    parts: [
      {
        id: "body",
        color: "#2c2f33",
        shape: { type: "sphere", radius: diameter / 2 },
      },
      {
        id: "handle",
        color: "#b8bcc2",
        shape: {
          type: "strut",
          radius: slim,
          from: { part: null, offset: { x: -half, y: top } },
          to: { part: null, offset: { x: half, y: top } },
        },
      },
      ...([
        { name: "left", end: "max", x: half },
        { name: "right", end: "min", x: -half },
      ] as const).map(
        ({ name, end, x }): IAutoMovieModelElement => ({
          id: `horn-${name}`,
          color: "#b8bcc2",
          shape: {
            type: "strut",
            radius: slim,
            from: { part: "handle", align: { y: end } },
            to: { part: "body", offset: { x } },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: null, offset: { y: top } },
        grip: "power",
        aperture: handleDiameter,
        length: KETTLEBELL_WINDOW,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
