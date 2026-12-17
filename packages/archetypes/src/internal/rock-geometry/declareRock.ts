import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeRock } from "../../nature/AutoMovieArchetypeRock";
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
            ? { type: "sphere", radius: diameter / 2 }
            : {
                type: "stone",
                diameter,
                seed: AutoMovieCoreRandom.deriveSeed(
                  AutoMovieCoreRandom.deriveSeed(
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
                start: { type: "centroid" },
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
                start: { type: "support", toward: { x: 0, y: 1, z: 0 } },
              },
            },
            {
              id: "side",
              kind: "surface",
              at: {
                part: "stone",
                start: {
                  type: "exit",
                  toward: { x: 0, y: 0, z: 1 },
                  align: { y: "center" },
                },
                facing: { out: { x: 0, y: 0, z: 1 } },
              },
            },
          ],
    physics: { density: 1000 * gravity, material: "stone", rests: "stone" },
  };
}
