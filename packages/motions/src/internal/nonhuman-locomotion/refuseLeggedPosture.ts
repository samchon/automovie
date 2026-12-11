import type { IAutoMovieEngineKernelError } from "@automovie/engine";
import type {
  IAutoMovieErrorRange,
} from "@automovie/interface";
import type { ILeggedRefusal } from "./ILeggedRefusal";

export function refuseLeggedPosture(
  axis: string,
  value: unknown,
  fix: string,
  reason: string = fix,
  feasible: IAutoMovieErrorRange | null = null,
  findings?: readonly IAutoMovieEngineKernelError[],
): ILeggedRefusal {
  return {
    success: false,
    axis,
    value,
    feasible,
    reason,
    fix,
    ...(findings === undefined ? {} : { findings }),
  };
}
