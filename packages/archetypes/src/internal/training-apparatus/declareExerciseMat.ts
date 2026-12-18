import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";

/** A foam mat lying flat on the floor, its length along Z. */
export function declareExerciseMat(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeExerciseMat.Dimension,
    {
      kind: AutoMovieArchetypeExerciseMat.Kind;
      size?: AutoMovieArchetypeExerciseMat.Size;
    }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeExerciseMat.Affordance,
  AutoMovieArchetypeExerciseMat.Dimension
> {
  const { length, width, thickness, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeExerciseMat.Dimension, number>
  >;
  const { kind, size } = dimensions.choices;
  return {
    id,
    name: size === undefined ? `${kind} mat` : `${kind} mat ${size}`,
    dimensions,
    parts: [
      {
        id: "mat",
        color: kind === "yoga" ? "#6a5acd" : "#2c2f33",
        shape: { type: "box", width, height: thickness, depth: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "mat", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "mat", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "foam" },
  };
}
