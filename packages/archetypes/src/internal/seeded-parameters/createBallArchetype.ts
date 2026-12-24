import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypePuck } from "../../models/sport/ball/AutoMovieArchetypePuck";
import { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeOvalBall } from "../../models/sport/equipment/AutoMovieArchetypeOvalBall";
import { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";

/** Reads a saved ball recipe using its canonical producer. */
export function createBallArchetype(
  params: AutoMovieArchetypeBall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBall.Affordance,
  AutoMovieArchetypeBall.Dimension
> {
  const { kind } = params;
  switch (kind) {
    case "football":
    case "futsal":
    case "basketball":
    case "volleyball":
    case "handball":
    case "tennis":
    case "tableTennis":
    case "padel":
    case "squash":
    case "baseball":
    case "softball":
    case "golf":
    case "cricket":
    case "bowling":
    case "pool":
    case "fieldHockey":
    case "lacrosse":
      return AutoMovieArchetypeSphericalBall.create({ ...params, kind }, seed);
    case "rugby":
    case "americanFootball":
      return AutoMovieArchetypeOvalBall.create({ ...params, kind }, seed);
    case "puck":
      return AutoMovieArchetypePuck.create(params, seed);
  }
}
