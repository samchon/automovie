import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { mirrorHumanBreastRelief } from "../../trunk-connections/breast-projection/mirrorHumanBreastRelief";

/** Delegate F1 breast relief reflection to `mirrorHumanBreastRelief`. */
export function humanF1BreastProjectionMirror(
  net: IAutoMovieLoftRelief,
  name: string,
): IAutoMovieLoftRelief {
  return mirrorHumanBreastRelief(net, name);
}
