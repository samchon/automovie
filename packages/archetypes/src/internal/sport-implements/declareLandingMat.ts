import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";

/** One foam bed on the floor, its length along the jump. */
export function declareLandingMat(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeLandingMat.Dimension,
    {
      kind: AutoMovieArchetypeLandingMat.Kind;
      layout?: AutoMovieArchetypeLandingMat.Layout;
    }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLandingMat.Affordance,
  AutoMovieArchetypeLandingMat.Dimension
> {
  const { length, width, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeLandingMat.Dimension, number>
  >;
  const { kind, layout } = dimensions.choices;
  return {
    id,
    name: kind === "highJump" ? "high jump mat" : `pole vault mat ${layout}`,
    dimensions,
    parts: [
      {
        id: "bed",
        color: "#2f5d9e",
        shape: { type: "box", width, height, depth: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "bed", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "bed", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
