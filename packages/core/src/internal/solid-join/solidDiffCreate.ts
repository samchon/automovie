import type { IAutoMovieSolidJoin } from "@automovie/interface";

import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import { solidJoinCreate } from "./solidJoinCreate";

export function solidDiffCreate(
  input: IAutoMovieSolidJoin.IInput,
  profiler?: IRealizationProfiler,
  family?: string,
): IAutoMovieSolidJoin.IResult {
  return solidJoinCreate(input, "inside", false, profiler, family, "diff");
}
