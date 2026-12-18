import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeKettlebell } from "../../gym/AutoMovieArchetypeKettlebell";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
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
  const slim: number = sumArchetypeTerms([0.5, handleDiameter]);
  const under: number = sumArchetypeTerms([-1, slim]);
  // The handle tops out at the height, and its ends lie its radius beyond the
  // window.
  const end = (side: 1 | -1) =>
    ({
      part: null,
      offset: { x: (side * KETTLEBELL_WINDOW) / 2, y: height },
      reach: { x: sumArchetypeTerms([side, slim]), y: under },
    }) as const;
  return {
    id,
    name: "kettlebell",
    dimensions,
    parts: [
      {
        id: "body",
        color: "#2c2f33",
        shape: { type: "sphere", radius: sumArchetypeTerms([0.5, diameter]) },
      },
      {
        id: "handle",
        color: "#b8bcc2",
        shape: {
          type: "strut",
          radius: slim,
          from: end(-1),
          to: end(1),
        },
      },
      ...([
        { name: "left", edge: "max", side: 1 },
        { name: "right", edge: "min", side: -1 },
      ] as const).map(
        ({ name, edge, side }): IAutoMovieModelElement => ({
          id: `horn-${name}`,
          color: "#b8bcc2",
          shape: {
            type: "strut",
            radius: slim,
            from: { part: "handle", align: { y: edge } },
            to: {
              part: "body",
              offset: { x: (side * KETTLEBELL_WINDOW) / 2 },
              reach: { x: sumArchetypeTerms([side, slim]) },
            },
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
        at: { part: null, offset: { y: height }, reach: { y: under } },
        grip: "power",
        aperture: handleDiameter,
        length: KETTLEBELL_WINDOW,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
