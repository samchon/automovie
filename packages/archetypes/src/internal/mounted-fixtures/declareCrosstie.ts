import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { touching } from "../contact-surfaces/touching";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";

/** A sawn timber lying across the approach, stepped on or over. */
export function declareCrosstie(
  params: AutoMovieArchetypeCrosstie.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeObstacle.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrosstie.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "crosstie",
    name: "railway crosstie",
    draw,
    parts: [
      {
        id: "crosstie",
        color: params.colors?.tie ?? FIXTURE_COLORS.crosstie.tie,
        shape: { type: "box", width: length, height, depth: width },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "crosstie", align: { y: "min", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "top",
        at: { part: "crosstie", align: { y: "max" } },
        width: length,
        depth: width,
      },
      {
        id: "edge",
        at: { part: "crosstie", align: { y: "max", z: "max" } },
        length,
      },
    ]),
    physics: { mass, material: "wood" },
  };
}
