import type {
  IAutoMovieConstructionProfileGrid,
  IAutoMoviePreparedConstructionProfile,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { createConstructionProfileGridGrid } from "./createConstructionProfileGridGrid";

export function createConstructionProfileGrid(
  prepared: IAutoMoviePreparedConstructionProfile.IPrepared,
  tolerance: number,
): IAutoMovieConstructionProfileGrid.IGrid[] {
  if (tolerance <= 0)
    AutoMovieEngineLoftAdmissionError.refuse(
      "Original profile tessellation needs a positive millimetre chord tolerance.",
    );
  const result: IAutoMovieConstructionProfileGrid.IGrid[] = [];
  for (const loop of prepared.definition.loops)
    result.push(createConstructionProfileGridGrid(prepared, loop, tolerance));
  return result;
}
