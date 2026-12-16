import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { humanTrunkReliefNetMirror } from "../../trunk/trunk-relief-net/humanTrunkReliefNetMirror";

/**
 * Reflect a chest-wall relief across the bilateral median plane `z = 0`:
 * negate phase interval, reverse column order, and negate the cast axis's Z
 * component (`Derived` reflection).
 */
export function mirrorHumanBreastRelief(
  net: IAutoMovieLoftRelief,
  name: string,
): IAutoMovieLoftRelief {
  return humanTrunkReliefNetMirror(net, name, 0);
}
