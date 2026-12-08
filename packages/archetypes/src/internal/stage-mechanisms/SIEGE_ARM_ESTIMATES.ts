import type { ISiegeArmEstimates } from "./ISiegeArmEstimates";

/**
 * Unsourced authored sizes, metres: post and base sections (beam also caps
 * the designed moving diameter), counterweight box, release control and
 * windlass height. Moving arm/cradle radius is designed from their whole
 * angular floor domain, separately from base/control stock.
 */
export const SIEGE_ARM_ESTIMATES: Readonly<ISiegeArmEstimates> = {
  post: 0.25,
  beam: 0.3,
  box: 1,
  pin: { aperture: 0.1, length: 0.3, pull: 0.3 },
  winch: 0.6,
};
