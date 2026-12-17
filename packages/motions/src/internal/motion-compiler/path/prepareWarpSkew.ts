import { AutoMovieCoreMotionWarp } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { WARP_SKEW_STEP } from "./WARP_SKEW_STEP";

/**
 * Prepare the share of a path's length travelled by each second.
 *
 * A skew warp spreads its correction over this share, so a pause takes none,
 * as Unreal Engine's skew warp does.
 *
 * @param path The authored point at a second.
 * @param start The second the warp opens.
 * @param land The second it lands.
 * @param offset The action's start in the film, seconds.
 */
export function prepareWarpSkew(
  path: (
    t: number,
  ) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null>,
  start: number,
  land: number,
  offset: number,
): IAutoMovieResult<(t: number) => number, IAutoMovieMotionError, null> {
  function finding(
    error: IAutoMovieMotionError | AutoMovieCoreMotionWarp.ISkewError,
  ): IAutoMovieMotionError {
    return error.domain === "motion"
      ? error
      : toHumanMotionError({
          kind: "parameter",
          axis: error.axis,
          value: error.value,
          feasible: error.feasible,
          reason: error.reason,
          fix: error.fix,
          source: error,
        }, offset + start);
  }
  const prepared: ReturnType<
    typeof AutoMovieCoreMotionWarp.prepareSkew<IAutoMovieMotionError>
  > = AutoMovieCoreMotionWarp.prepareSkew(path, start, land, WARP_SKEW_STEP);
  const notes: { warnings?: IAutoMovieMotionError[] } =
    prepared.warnings === undefined
      ? {}
      : { warnings: prepared.warnings.map(finding) };
  return prepared.success
    ? { success: true, value: prepared.value, ...notes }
    : {
        success: false,
        value: null,
        errors: prepared.errors.map(finding),
        ...notes,
      };
}
