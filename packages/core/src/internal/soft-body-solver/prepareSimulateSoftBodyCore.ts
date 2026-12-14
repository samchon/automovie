import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import {
  validateSoftBodyStep,
} from "../soft-body-validation/validateSoftBodyStep";
import type { ISoftBodyIntegrator } from "./ISoftBodyIntegrator";
import { prepareSoftBodyIntegrator } from "./prepareSoftBodyIntegrator";

/**
 * Prepare the integration of an admitted cloth domain from its authored rest
 * boundary, read at one absolute fixed step. Without declared compliance and
 * contact the solve is the plain position-based one, operation for operation.
 * With compliance, each sweep projects prepared edges as compliant
 * constraints with their own multipliers
 * (`prepareSolveSoftBodyCompliantSweep`); with contact, a collider's push is
 * followed by Coulomb friction (`prepareApplySoftBodyFriction`). A body with
 * aerodynamics or pressure receives the corresponding impulses before
 * position prediction.
 * A released moving anchor regains its mass and leaves at its last target
 * velocity. Each position and rate must be representable at the step
 * boundary. An observer reads completed steps and the held particles' loads
 * from the compliant distance constraints.
 *
 * Indexed topology is bound once. Its interior hinges and unique edge
 * constraints share the fixed-step integration and contact projections.
 * A domain's tethers, a sheet's dihedral bends and a skin join each sweep in
 * a fixed order: dihedral bends, the distance sweep, tethers, self-contact,
 * then the skin, so a back stop holds at the end of every sweep. A skin needs
 * `boundaries`.
 */
export function prepareSimulateSoftBodyCore(
  domain: ISoftBodyDomainOrCloth,
  state: string | null,
): (
  step: number,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[] | null,
  observer?: IAutoMovieSoftBodyObserver | null,
) => IAutoMovieSoftBodyState {
  const begin: ReturnType<typeof prepareSoftBodyIntegrator> =
    prepareSoftBodyIntegrator(domain, state, undefined);
  return (
    step: number,
    boundaries: readonly IAutoMovieSoftBodyBoundarySample[] | null,
    observer: IAutoMovieSoftBodyObserver | null = null,
  ): IAutoMovieSoftBodyState => {
    validateSoftBodyStep(domain, step);
    const run: ISoftBodyIntegrator = begin(
      boundaries === null ? null : boundaries[0]!,
    );
    for (let index: number = 1; index <= step; ++index)
      run.advance(boundaries?.[index] ?? null, observer, false);
    return run.read();
  };
}
