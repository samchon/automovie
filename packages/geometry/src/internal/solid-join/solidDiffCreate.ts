
import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import type { ISolidJoinComposeScope } from "./ISolidJoinComposeScope";
import { solidJoinCreate } from "./solidJoinCreate";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";

export function solidDiffCreate(
  input: IAutoMovieSolidJoin.IInput,
  profiler?: IRealizationProfiler,
  family?: string,
  scope?: ISolidJoinComposeScope,
): IAutoMovieSolidJoin.IResult {
  return solidJoinCreate(
    input,
    "inside",
    false,
    profiler,
    family,
    "diff",
    scope,
  );
}
