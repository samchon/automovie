import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import type { IStreetFixtureChoices } from "./IStreetFixtureChoices";

/** A round base, a shaft up to the mounting height and a luminaire on it. */
export function declareLampPost(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStreetFixture.Dimension,
    IStreetFixtureChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLampPost.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const { height, diameter, base, baseHeight, head, headHeight, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeLampPost.Dimension, number>
    >;
  const shaft: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { height: 1 } },
        { factor: -1, powers: { baseHeight: 1 } },
      ],
    },
    { height, baseHeight },
  );
  const radius = (across: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 0.5, powers: { across: 1 } }] },
      { across },
    );
  const color: string = "#2f3236";
  return {
    id,
    name: "lamp post",
    dimensions,
    parts: [
      {
        id: "base",
        color,
        shape: { type: "cylinder", radius: radius(base), height: baseHeight },
      },
      {
        id: "shaft",
        color,
        shape: { type: "cylinder", radius: radius(diameter), height: shaft },
      },
      {
        id: "luminaire",
        color: "#f4f1e0",
        shape: { type: "cylinder", radius: radius(head), height: headHeight },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "shaft", align: { y: "min" } },
      },
      {
        parent: { part: "shaft", align: { y: "max" } },
        child: { part: "luminaire", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "post",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "shaft",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: shaft,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
