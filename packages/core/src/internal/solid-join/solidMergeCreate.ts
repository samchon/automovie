import type { IAutoMovieSolidJoin } from "@automovie/interface";

import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import { solidJoinCreate } from "./solidJoinCreate";

export function solidMergeCreate(
  input: IAutoMovieSolidJoin.IInput,
  profiler?: IRealizationProfiler,
  family?: string,
): IAutoMovieSolidJoin.IResult {
  return solidJoinCreate(input, "outside", false, profiler, family, "merge");
}
