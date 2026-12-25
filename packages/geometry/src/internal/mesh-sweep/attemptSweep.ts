import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";

/** Take one step of a sweep, and tell the input at `path` that the step cannot use. */
export function attemptSweep<Value>(
  path: string,
  value: unknown,
  step: () => Value,
): IAutoMovieResult<Value, IAutoMovieGeometryError, null> {
  try {
    return { success: true, value: step() };
  } catch (error: unknown) {
    // A step refuses its input by a plain error. Any other kind is a fault of the code.
    if (!(error instanceof Error) || error.constructor !== Error) throw error;
    return refuseGeometry("surface", error.message, { path, value });
  }
}
