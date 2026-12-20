import { AutoMovieCoreModelCompiler } from "@automovie/core";
import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeRock } from "../../models/nature/AutoMovieArchetypeRock";
import type { IRockChoices } from "./IRockChoices";

/**
 * One stone at its specific gravity over water's 1000 kg per cubic metre.
 *
 * @param seed Draws the outline of an irregular stone.
 */
export function declareRock(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeRock.Dimension,
    IRockChoices
  >,
  id: string | undefined,
  seed: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRock.Affordance,
  AutoMovieArchetypeRock.Dimension
> {
  const { diameter, gravity } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeRock.Dimension, number>
  >;
  const { kind, form } = dimensions.choices;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
    { diameter },
  );
  const density: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1000, powers: { gravity: 1 } }] },
    { gravity },
  );
  return {
    id,
    name: kind,
    dimensions,
    parts: [
      {
        id: "stone",
        color: "#7d7a74",
        surface: "stone",
        shape:
          form === "ball"
            ? { type: "sphere", radius }
            : {
                type: "stone",
                diameter,
                seed: AutoMovieGeometryRandom.deriveSeed(
                  AutoMovieGeometryRandom.deriveSeed(
                    String(seed),
                    "archetype",
                    "rock",
                  ),
                  "form",
                ),
              },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "stone", align: { y: "min" } } },
    ],
    sites:
      kind === "cobble"
        ? [
            {
              id: "grip",
              kind: "handle",
              symmetry: "round",
              at: {
                part: "stone",
                align: { x: "centroid", y: "centroid", z: "centroid" },
                facing: {
                  out: { x: -1, y: 0, z: 0 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              grip: "power",
              aperture: diameter,
            },
          ]
        : [
            {
              id: "top",
              kind: "surface",
              at: {
                part: "stone",
                farthest: { x: 0, y: 1, z: 0 },
              },
            },
            {
              id: "side",
              kind: "surface",
              at: {
                part: "stone",
                cast: {
                  from: { part: "stone", align: { y: "center" } },
                  toward: { x: 0, y: 0, z: 1 },
                  stop: "exit",
                },
                facing: { out: { x: 0, y: 0, z: 1 } },
              },
            },
          ],
    physics: { density, material: "stone", rests: "stone" },
  };
}
