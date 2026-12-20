import type { IAutoMovieValueDriver } from "@automovie/interface";

import { orderAuthoredValueDrivers } from "./orderAuthoredValueDrivers";

/**
 * Order value drivers so each producer precedes the drivers that read its
 * channels.
 *
 * Independent entries use the existing depth-first input order. A dependency
 * cycle throws. The result is a new list of the original descriptors.
 */
export function orderValueDrivers(
  drivers: readonly IAutoMovieValueDriver[],
): IAutoMovieValueDriver[] {
  const result = orderAuthoredValueDrivers(drivers, "$input.drivers");
  if (!result.success) throw new Error(result.errors[0]!.reason);
  return result.value;
}
