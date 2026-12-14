import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import {
  prepareSimulateSoftBodyCore,
} from "../soft-body-solver/prepareSimulateSoftBodyCore";
import {
  prepareSoftBodyBoundaryValidation,
} from "../soft-body-validation/prepareSoftBodyBoundaryValidation";

/**
 * Prepare the replay of cloth against a complete resolved moving boundary for
 * every absolute step from zero through the target. Static colliders remain
 * active. Each sample holds every authored moving anchor or releases it, and
 * carries each skin bone once when the domain declares a skin; an observer
 * reads every completed step. This public API currently reaches portable tests
 * through the wearable resolver; no production/viewer host wires that live
 * solver.
 */
export function prepareSimulateSoftBodyWithBoundaries(
  domain: ISoftBodyDomainOrCloth,
  state: string | null = null,
): (
  step: number,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  observer?: IAutoMovieSoftBodyObserver | null,
) => IAutoMovieSoftBodyState {
  const validate: ReturnType<typeof prepareSoftBodyBoundaryValidation> =
    prepareSoftBodyBoundaryValidation(domain, undefined);
  const simulate: ReturnType<typeof prepareSimulateSoftBodyCore> =
    prepareSimulateSoftBodyCore(domain, state);
  return (
    step: number,
    boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
    observer: IAutoMovieSoftBodyObserver | null = null,
  ): IAutoMovieSoftBodyState => {
    if (boundaries.length !== step + 1)
      throw new Error(
        `soft body "${domain.id}" needs one moving boundary for every step from 0 through ${step}`,
      );
    for (const [index, boundary] of boundaries.entries())
      validate(boundary, index);
    return simulate(step, boundaries, observer);
  };
}
