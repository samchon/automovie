import type { ITrafficConeProportions } from "./ITrafficConeProportions";

/**
 * The Brimar 28 in cone's base, foot and top (13.4, 9.8 and 2.1 in), as
 * `STREET_FIXTURE_BRIMAR` reads them. The base plate's thickness is an
 * estimate.
 */
export const TRAFFIC_CONE_PROPORTIONS: Readonly<ITrafficConeProportions> = {
  base: 13.4 / 28,
  foot: 9.8 / 28,
  top: 2.1 / 28,
  plate: 0.04,
};
