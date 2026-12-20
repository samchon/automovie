import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";

/** One foam bed on the floor, its length along the jump. */
export function declareLandingMat(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeLandingMat.Dimension>,
  params: AutoMovieArchetypeLandingMat.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLandingMat.Affordance,
  AutoMovieArchetypeLandingMat.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const { kind } = params;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "landingMat",
    name: kind === "highJump" ? "high jump mat" : "pole vault mat",
    draw,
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
