import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePlyoBox } from "../../models/gym/AutoMovieArchetypePlyoBox";

/** A closed wooden box on the floor, stepped or jumped onto. */
export function declarePlyoBox(
  draw: IAutoMovieModelDraw<AutoMovieArchetypePlyoBox.Dimension>,
  params: AutoMovieArchetypePlyoBox.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePlyoBox.Affordance,
  AutoMovieArchetypePlyoBox.Dimension
> {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;

  return {
    type: "model", location: params.location, id: params.id ?? "plyoBox",
    name: "plyometric box",
    draw,
    parts: [
      { id: "box", color: "#c9a36b", shape: { type: "box", width, height, depth } },
    ],
    connections: [
      { parent: { part: null }, child: { part: "box", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "box", align: { y: "max" } },
        width,
        depth,
      },
    ],
    physics: { mass, material: "wood", rests: "wood" },
  };
}
