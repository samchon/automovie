import type {
  IAutoMovieErrorLocation,
  IAutoMovieResult,
} from "@automovie/interface";

import type { MovementError } from "./MovementError";

/**
 * Address a kernel's findings to the declaration that holds its input.
 *
 * A kernel names its own argument `$input`. The finding keeps the kernel's
 * measurement and takes the declared path and the film address it lacks.
 *
 * @param result The kernel's result.
 * @param path The declared path of the kernel's argument.
 * @param location Where to look in the film, below the kernel's own address.
 * @returns The same result with its findings addressed.
 */
export function locateMovementFindings<T, Error extends MovementError, Fallback>(
  result: IAutoMovieResult<T, Error, Fallback>,
  path: string,
  location: IAutoMovieErrorLocation = {},
): IAutoMovieResult<T, Error, Fallback> {
  const address = (finding: Error): Error => ({
    ...finding,
    path: finding.path.startsWith("$input")
      ? path + finding.path.slice("$input".length)
      : `${path}.${finding.path}`,
    location: { ...location, ...finding.location },
  });
  const warnings: Pick<IAutoMovieResult.ISuccess<T, Error>, "warnings"> =
    result.warnings === undefined
      ? {}
      : { warnings: result.warnings.map(address) };
  return result.success
    ? { success: true, value: result.value, ...warnings }
    : {
        success: false,
        value: result.value,
        errors: result.errors.map(address),
        ...warnings,
      };
}
