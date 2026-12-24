
import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import type { ISolidJoinComposeScope } from "./ISolidJoinComposeScope";
import { solidJoinClampCreate } from "./solidJoinClampCreate";
import { solidJoinCompose } from "./solidJoinCompose";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";
import type { IAutoMovieSolidRail } from "../../geometry/solid/IAutoMovieSolidRail";

export function solidJoinCreate(
  input: IAutoMovieSolidJoin.IInput,
  keep: IAutoMovieSolidRail.Keep,
  projectLeanAtRail: boolean = false,
  profiler?: IRealizationProfiler,
  family?: string,
  op: "merge" | "diff" = keep === "outside" ? "merge" : "diff",
  scope?: ISolidJoinComposeScope,
): IAutoMovieSolidJoin.IResult {
  return input.clamp !== undefined
    ? solidJoinClampCreate(
        input,
        (
          clamped: IAutoMovieSolidJoin.IInput,
          activeScope: ISolidJoinComposeScope,
        ): IAutoMovieSolidJoin.IResult =>
          solidJoinCompose(
            clamped,
            keep,
            projectLeanAtRail,
            profiler,
            family,
            op,
            activeScope,
          ),
        profiler,
        family,
        op,
        scope,
      )
    : solidJoinCompose(
        input,
        keep,
        projectLeanAtRail,
        profiler,
        family,
        op,
        scope,
      );
}
