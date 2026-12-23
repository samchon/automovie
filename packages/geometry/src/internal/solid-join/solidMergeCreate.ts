
import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import type { ISolidJoinComposeScope } from "./ISolidJoinComposeScope";
import { solidJoinCreate } from "./solidJoinCreate";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";

export function solidMergeCreate(
  input: IAutoMovieSolidJoin.IInput,
  profiler?: IRealizationProfiler,
  family?: string,
  scope?: ISolidJoinComposeScope,
): IAutoMovieSolidJoin.IResult {
  return solidJoinCreate(
    input,
    "outside",
    false,
    profiler,
    family,
    "merge",
    scope,
  );
}
