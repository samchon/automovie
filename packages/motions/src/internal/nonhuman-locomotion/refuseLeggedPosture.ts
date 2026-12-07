import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
} from "@automovie/interface";

export function refuseLeggedPosture(
  axis: string,
  value: unknown,
  fix: string,
  reason: string = fix,
  feasible: IAutoMovieMotionLegged.IRange | null = null,
): IAutoMovieMotionLeggedFailure {
  return { success: false, axis, value, feasible, reason, fix };
}
