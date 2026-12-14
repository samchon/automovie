import type { IAutoMovieSoftNamedState } from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";

/**
 * Whether a domain declares a named state; none is always declared.
 */
export function declaresSoftBodyState(
  domain: Pick<ISoftBodyDomainOrCloth, "states">,
  state: string | null,
): boolean {
  return (
    state === null ||
    domain.states.some(
      (candidate: IAutoMovieSoftNamedState): boolean => candidate.id === state,
    )
  );
}
