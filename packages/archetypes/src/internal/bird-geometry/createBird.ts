import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { BIRD_BANDS } from "./BIRD_BANDS";
import { BIRD_UNITS } from "./BIRD_UNITS";
import { declareBird } from "./declareBird";

/** Declare the standing bird with its wings spread on their hinges. */
export function createBird(
  params: AutoMovieArchetypeBird.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBird.Affordance,
  AutoMovieArchetypeBird.Dimension
> {
  const { location: _location, id: _id, ...fixed } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeBird.Dimension> = {
    family: "bird",
    units: BIRD_UNITS,
    seed,
    fixed,
    bands: BIRD_BANDS,
  };
  return declareBird(draw, params);
}
