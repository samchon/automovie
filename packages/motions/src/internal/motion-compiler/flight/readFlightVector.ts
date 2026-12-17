import type { IAutoMovieCoreKernelError } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { flightError } from "./flightError";

/** Snapshot a world vector once before passing it into the exact contact kernel. */
export function readFlightVector<Cause extends string>(
  vector: IAutoMovieVector3,
  axis: string,
  cause: Cause,
  errors: IAutoMovieCoreKernelError<Cause>[],
): IAutoMovieVector3 {
  const result: IAutoMovieVector3 = { x: vector.x, y: vector.y, z: vector.z };
  for (const field of ["x", "y", "z"] as const) {
    const value: number = result[field];
    if (!Number.isFinite(value))
      errors.push(flightError(cause, `${axis}.${field}`, value, "Supply a finite world component."));
  }
  return result;
}
