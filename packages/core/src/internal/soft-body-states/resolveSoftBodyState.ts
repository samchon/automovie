import type {
  IAutoMovieSoftAnchorPose,
  IAutoMovieSoftNamedState,
} from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import { undeclaredSoftBodyState } from "./undeclaredSoftBodyState";

/**
 * One declared state's anchor targets, none for no state.
 */
export function resolveSoftBodyState(
  domain: Pick<ISoftBodyDomainOrCloth, "id" | "states">,
  state: string | null,
): readonly IAutoMovieSoftAnchorPose[] {
  if (state === null) return [];
  const named: IAutoMovieSoftNamedState | undefined = domain.states.find(
    (candidate: IAutoMovieSoftNamedState): boolean => candidate.id === state,
  );
  if (named === undefined) throw undeclaredSoftBodyState(domain, state);
  return named.anchors;
}
