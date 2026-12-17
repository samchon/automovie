import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypePoolWater } from "../../sport/field/AutoMovieArchetypePoolWater";

/** A level translucent rectangle at Y = 0, seen from above. */
export function declarePoolWater(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypePoolWater.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<"water", AutoMovieArchetypePoolWater.Dimension> {
  const { width, length } = dimensions.values as Readonly<
    Record<AutoMovieArchetypePoolWater.Dimension, number>
  >;
  return {
    id,
    name: "Pool water",
    dimensions,
    parts: [
      {
        id: "surface",
        color: "#439dc6",
        opacity: 0.42,
        roughness: 0.42,
        shape: {
          type: "sheet",
          outline: [
            { x: -width / 2, y: -length / 2 },
            { x: width / 2, y: -length / 2 },
            { x: width / 2, y: length / 2 },
            { x: -width / 2, y: length / 2 },
          ],
        },
      },
    ],
    connections: [
      { parent: { part: null, turn: { x: -90 } }, child: { part: "surface" } },
    ],
    sites: [
      {
        id: "water",
        kind: "surface",
        at: { part: null },
        width,
        depth: length,
      },
    ],
    physics: null,
  };
}
