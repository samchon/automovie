import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";

/** A board on the floor that a vaulter takes off from with both feet. */
export function declareSpringboard(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeSpringboard.Dimension>,
  params: Pick<AutoMovieArchetypeSpringboard.IParams, "location" | "id">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpringboard.Affordance,
  AutoMovieArchetypeSpringboard.Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;

  return {
    type: "model", location: params.location, id: params.id ?? "springboard",
    name: "springboard",
    draw,
    parts: [
      {
        id: "board",
        color: "#c9b48a",
        shape: { type: "box", width, height, depth: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "board", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "board", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
