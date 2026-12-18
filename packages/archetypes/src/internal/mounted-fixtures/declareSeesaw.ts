import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";

/** The fixed post a seesaw's beam rocks on, with the ground under the beam. */
export function declareSeesaw(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSeesaw.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeesaw.Affordance,
  AutoMovieArchetypeSeesaw.Dimension
> {
  const { pivot, length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSeesaw.Dimension, number>
  >;
  return {
    id,
    name: "seesaw",
    dimensions,
    parts: [
      {
        id: "post",
        color: "#c1121f",
        shape: { type: "box", width: 0.2, height: pivot, depth: 0.2 },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "post", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "ground",
        kind: "surface",
        at: { part: null },
        width: 1,
        depth: length,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
