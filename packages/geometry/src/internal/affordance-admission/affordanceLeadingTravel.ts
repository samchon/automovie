import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceTravelRange,
} from "@automovie/interface";

import * as AutoMovieGeometryAffordanceAdmissionOperations from "../../operations/AutoMovieGeometryAffordanceAdmissionOperations";

const prepareAffordanceLeadingTravel = AutoMovieGeometryAffordanceAdmissionOperations.prepareAffordanceLeadingTravel;

/**
 * The unique leader travel that gives a requested follower travel.
 *
 * @param follows The coupling, in each articulation's travel unit.
 * @param follower The requested follower travel.
 * @param domain The leader's legal range, when known. Its forward images
 *   admit and recover the exact endpoints before inverse arithmetic can round
 *   outside them.
 * @returns The leader travel, or null for a zero ratio, a malformed or
 *   non-monotone table, an inverse that overflows binary64, or a request
 *   outside the table's image. This does not grant permission to drive a
 *   follower; `reversible` grants that at the state boundary.
 */
export function affordanceLeadingTravel(
  follows: IAutoMovieAffordanceCoupling,
  follower: number,
  domain?: IAutoMovieAffordanceTravelRange.IResult,
): number | null {
  return prepareAffordanceLeadingTravel(follows, domain)(follower);
}
