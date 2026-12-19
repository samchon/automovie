import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypePlyoBox } from "../../models/gym/AutoMovieArchetypePlyoBox";

/** A closed wooden box on the floor, stepped or jumped onto. */
export function declarePlyoBox(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypePlyoBox.Dimension,
    { kind: AutoMovieArchetypePlyoBox.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePlyoBox.Affordance,
  AutoMovieArchetypePlyoBox.Dimension
> {
  const { height, width, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypePlyoBox.Dimension, number>
  >;
  return {
    id,
    name: "plyometric box",
    dimensions,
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
