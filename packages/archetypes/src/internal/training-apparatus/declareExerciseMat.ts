import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";

/** A foam mat lying flat on the floor, its length along Z. */
export function declareExerciseMat(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeExerciseMat.Dimension>,
  params: AutoMovieArchetypeExerciseMat.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeExerciseMat.Affordance,
  AutoMovieArchetypeExerciseMat.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const { kind, size } = params;
  return {
    type: "model", location: params.location, id: params.id ?? "exerciseMat",
    name: size === undefined ? `${kind} mat` : `${kind} mat ${size}`,
    draw,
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
