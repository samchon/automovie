import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { INSECT_BANDS } from "./INSECT_BANDS";
import { INSECT_UNITS } from "./INSECT_UNITS";
import { declareInsect } from "./declareInsect";

/** Declare the standing honey bee with its wings spread at mid-stroke. */
export function createInsect(
  params: AutoMovieArchetypeInsect.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInsect.Affordance,
  AutoMovieArchetypeInsect.Dimension
> {
  const { location: _location, id: _id, ...fixed } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeInsect.Dimension> = {
    family: "insect",
    units: INSECT_UNITS,
    seed,
    fixed,
    bands: INSECT_BANDS,
  };
  return declareInsect(draw, params);
}
