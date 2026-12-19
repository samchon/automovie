import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import type { ICrosstieChoices } from "./ICrosstieChoices";

/** A sawn timber lying across the approach, stepped on or over. */
export function declareCrosstie(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeCrosstie.Dimension,
    ICrosstieChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrosstie.Affordance,
  AutoMovieArchetypeCrosstie.Dimension
> {
  const { length, height, width, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeCrosstie.Dimension, number>
  >;
  return {
    id,
    name: "railway crosstie",
    dimensions,
    parts: [
      {
        id: "crosstie",
        color: "#5b4636",
        shape: { type: "box", width: length, height, depth: width },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "crosstie", align: { y: "min", z: "min" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "surface",
        at: { part: "crosstie", align: { y: "max" } },
        width: length,
        depth: width,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: "crosstie", align: { y: "max", z: "max" } },
        length,
      },
    ],
    physics: { mass, material: "wood" },
  };
}
