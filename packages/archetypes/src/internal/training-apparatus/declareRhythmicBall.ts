import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeRhythmicBall } from "../../gym/AutoMovieArchetypeRhythmicBall";

/** A rubber sphere resting on the floor, carried on a palm under it. */
export function declareRhythmicBall(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeRhythmicBall.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRhythmicBall.Affordance,
  AutoMovieArchetypeRhythmicBall.Dimension
> {
  const { diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeRhythmicBall.Dimension, number>
  >;
  return {
    id,
    name: "rhythmic gymnastics ball",
    dimensions,
    parts: [
      {
        id: "ball",
        color: "#e84d71",
        shape: { type: "sphere", radius: diameter / 2 },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ball", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "ball" },
        aperture: diameter,
      },
      {
        id: "palm",
        kind: "surface",
        at: {
          part: "ball",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "rubber" },
  };
}
