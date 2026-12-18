import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypePoolWater } from "../../models/sport/field/AutoMovieArchetypePoolWater";

/** A level translucent rectangle at Y = 0, seen from above. */
export function declarePoolWater(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypePoolWater.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<"water", AutoMovieArchetypePoolWater.Dimension> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypePoolWater.Dimension, number>
  >;
  const { width, length } = values;
  const across = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { width: 1 } }] },
      values,
    );
  const along = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { length: 1 } }] },
      values,
    );
  const [left, right] = [across(-0.5), across(0.5)];
  const [near, far] = [along(-0.5), along(0.5)];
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
            { x: left, y: near },
            { x: right, y: near },
            { x: right, y: far },
            { x: left, y: far },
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
