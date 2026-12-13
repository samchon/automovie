import type {
  IAutoMovieSoftBodyState,
  IAutoMovieSoftCollider,
} from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import { validateSoftBodyStep } from "../soft-body-validation/validateSoftBodyStep";
import type { ISoftBodyIntegrator } from "./ISoftBodyIntegrator";
import { prepareSoftBodyIntegrator } from "./prepareSoftBodyIntegrator";

/**
 * Prepare the replay of one admitted cloth domain without resolved moving
 * samples, read at an absolute fixed-clock step. Body capsules and a skin are
 * refused. Bound anchors use their static or rest targets. Domain admission
 * is the caller's responsibility. With fixed inputs and no step observer,
 * forward reads continue the last successful run. Earlier reads and reads
 * after a failed advance restart at rest.
 */
export function prepareSimulateSoftBody(
  domain: ISoftBodyDomainOrCloth,
  state: string | null = null,
): (step: number) => IAutoMovieSoftBodyState {
  // A domain that needs moving boundaries is refused where it is replayed.
  const unresolved: string | null = domain.colliders.some(
    (collider: IAutoMovieSoftCollider): boolean =>
      collider.kind === "body-capsule",
  )
    ? "body capsules"
    : "lattice" in domain && (domain.skin ?? null) !== null
      ? "its skin"
      : null;
  if (unresolved !== null)
    return (): never => {
      throw new Error(
        `soft body "${domain.id}" needs resolved moving boundaries for ${unresolved}`,
      );
    };
  const begin: ReturnType<typeof prepareSoftBodyIntegrator> =
    prepareSoftBodyIntegrator(domain, state, undefined);
  let previous: ISoftBodyIntegrator | null = null;
  return (step: number): IAutoMovieSoftBodyState => {
    validateSoftBodyStep(domain, step);
    const run: ISoftBodyIntegrator =
      previous !== null && previous.step <= step ? previous : begin(null);
    // A failed projection can leave the in-place working arrays half updated.
    previous = null;
    while (run.step < step) run.advance(null, null, false);
    const result: IAutoMovieSoftBodyState = run.read();
    previous = run;
    return result;
  };
}
