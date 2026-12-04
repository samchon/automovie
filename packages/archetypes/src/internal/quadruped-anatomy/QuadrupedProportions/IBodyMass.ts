import type { IMassShares } from "./IMassShares";

/**
 * The mass shares of a body, with the withers' ball's share, which a species
 * without a separate withers part sets to 0.
 */
export interface IBodyMass extends IMassShares {
  /** The withers' ball's share. */
  withers: number;
}
