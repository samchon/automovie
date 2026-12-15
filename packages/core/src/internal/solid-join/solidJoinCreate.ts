import type {
  IAutoMovieSolidJoin,
  IAutoMovieSolidRail,
} from "@automovie/interface";

import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import { solidJoinClampCreate } from "./solidJoinClampCreate";
import { solidJoinCompose } from "./solidJoinCompose";

export function solidJoinCreate(
  input: IAutoMovieSolidJoin.IInput,
  keep: IAutoMovieSolidRail.Keep,
  projectLeanAtRail: boolean = false,
  profiler?: IRealizationProfiler,
  family?: string,
  op: "merge" | "diff" = keep === "outside" ? "merge" : "diff",
): IAutoMovieSolidJoin.IResult {
  return input.clamp === true
    ? solidJoinClampCreate(
        input,
        (clamped: IAutoMovieSolidJoin.IInput): IAutoMovieSolidJoin.IResult =>
          solidJoinCompose(clamped, keep, projectLeanAtRail, profiler, family, op),
        profiler,
        family,
        op,
      )
    : solidJoinCompose(input, keep, projectLeanAtRail, profiler, family, op);
}
