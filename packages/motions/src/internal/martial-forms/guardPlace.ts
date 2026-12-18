import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IFormPlace } from "./IFormPlace";
import { GUARDS } from "./martial-art-stance-forms/GUARDS";
import type { GuardCarriage } from "./martial-art-stance-forms/GuardCarriage";
import type { IGuardSite } from "./martial-art-stance-forms/IGuardSite";

/** A held guard's fist, knuckles ahead and the palm to the midline. */
export function guardPlace(
  guard: GuardCarriage,
  side: AutoMovieHumanSide,
  lead: AutoMovieHumanSide,
): IFormPlace {
  const { inward, up, forward }: IGuardSite =
    GUARDS[guard][side === lead ? "lead" : "rear"];
  return {
    out: { shoulderHalfWidth: -inward },
    up: { upperArm: up },
    ahead: { upperArm: forward, forearm: forward },
    palm: "in",
  };
}
