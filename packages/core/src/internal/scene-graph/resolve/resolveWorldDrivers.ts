import { IAutoMovieDriver, IAutoMovieTransform } from "@automovie/interface";

import { prepareResolveWorldDrivers } from "./prepareResolveWorldDrivers";

/**
 * Apply aim, parent and supported analytic or iterative IK descriptors to
 * world matrices.
 *
 * Producer order determines which updates later drivers read. Changed
 * descendants are recomposed in the supplied child index. Unsupported
 * descriptors remain deferred. Aim and IK expect admitted nondegenerate
 * geometry and use solver tolerances.
 */
export function resolveWorldDrivers(
  drivers: IAutoMovieDriver[],
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
  childrenById: Map<string, string[]>,
): IAutoMovieDriver[] {
  return prepareResolveWorldDrivers(drivers, childrenById)(world, localById);
}
