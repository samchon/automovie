import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";
import { AutoMovieEngineAffordanceValidation } from "../AutoMovieEngineAffordanceValidation";
import type { IEndpointDomain } from "./IEndpointDomain";

/*
 * Refuse values outside the legal domain's forward image, recover its exact
 * bounds, or leave an interior request to inversion.
 */
export function endpoint(
  follows: IAutoMovieAffordanceCoupling,
  follower: number,
  domain: IEndpointDomain,
  direction: number,
): number | null | undefined {
  for (const [bound, sign] of [
    [domain.minimum, -1],
    [domain.maximum, 1],
  ] as const) {
    if (bound === null) continue;
    const image: number = AutoMovieEngineAffordanceValidation.affordanceFollowedTravel(follows, bound);
    // A bound whose forward image overflowed binary64 cannot bracket a request.
    if (Math.abs(image) === Infinity) return null;
    if (direction * sign * (follower - image) > 0) return null;
    if (follower === image) return bound;
  }
  return undefined;
}
