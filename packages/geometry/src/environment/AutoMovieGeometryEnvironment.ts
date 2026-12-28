import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { environmentSight } from "../internal/environment-runtime/environmentSight";
import { installEnvironment } from "../internal/environment-runtime/installEnvironment";
import { bindPartSpaceQuantities as bindPartSpaceQuantitiesInternal } from "../internal/part-model/bindPartSpaceQuantities";

/** Spatial compilation and retained environment queries. */
export namespace AutoMovieGeometryEnvironment {
  /** Install the environment family in the owning compiler's registry. */
  export function install(
    registry: IAutoMovieCompilerRegistry,
    resolveSpace?: Parameters<typeof installEnvironment>[1],
    resolvePartUse?: Parameters<typeof installEnvironment>[2],
  ): ReturnType<typeof installEnvironment> {
    return installEnvironment(registry, resolveSpace, resolvePartUse);
  }

  /**
   * Evaluate demanded visibility relations through portal-clipped openings.
   * Performs zero visibility work when `demands` is empty.
   */
  export function evaluateSights(
    props: environmentSight.IProps,
  ): readonly environmentSight.IAnswer[] {
    return environmentSight(props);
  }

  /**
   * Check a piecewise-linear camera path against a backdrop's minimum viewing
   * distance using exact analytical segment-to-AABB distance intervals.
   */
  export function checkBackdropDistance(
    props: Parameters<typeof environmentSight.checkBackdropDistance>[0],
  ): ReturnType<typeof environmentSight.checkBackdropDistance> {
    return environmentSight.checkBackdropDistance(props);
  }

  /**
   * Evaluate a space hierarchy's named quantities (`draw`, `values`, `bindings`, `seed`)
   * and bind expressions across `layout`, `places`, `openings`, `ways`, and `children`.
   * Pure and idempotent on already-bound spaces.
   */
  export function bindPartSpaceQuantities(
    space: Parameters<typeof bindPartSpaceQuantitiesInternal>[0],
    options?: Parameters<typeof bindPartSpaceQuantitiesInternal>[1],
  ): ReturnType<typeof bindPartSpaceQuantitiesInternal> {
    return bindPartSpaceQuantitiesInternal(space, options);
  }
}
