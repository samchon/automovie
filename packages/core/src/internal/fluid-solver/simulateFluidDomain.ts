import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { prepareFluidDomainReplay } from "./prepareFluidDomainReplay";

/**
 * Replay a caller-admitted fluid domain from its authored depths and still
 * faces to one absolute step of its fixed clock, on the Arakawa C grid with
 * upwind continuity, a per-donor positivity limiter and explicit ledgers.
 */
export function simulateFluidDomain(
  domain: IAutoMovieFluidDomain,
  step: number,
): IAutoMovieFluidState {
  // One read has no earlier state to return to.
  return prepareFluidDomainReplay(domain, { bytes: 0 })(step);
}
