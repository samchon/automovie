import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { FIREARM_BORROWED } from "../stage-mechanisms/FIREARM_BORROWED";
import { HANDGUN_TRIGGER_SOURCE } from "./HANDGUN_TRIGGER_SOURCE";
import { HANDGUN_UNPUBLISHED_SOURCE } from "./HANDGUN_UNPUBLISHED_SOURCE";

/**
 * The bands of the dimensions a model leaves, the same for both frames: each
 * drawn only for a model that does not give it.
 */
export const HANDGUN_SHARED: Readonly<
  Record<
    | "width"
    | "triggerReach"
    | "triggerTravel"
    | "gripDepth"
    | "muzzleVelocity"
    | "lockTime",
    IAutoMovieArchetypeBand
  >
> = {
  width: AutoMovieArchetypeBand.metres(
    0.0255,
    0.0255,
    "slide width: SIG SAUER publishes only the overall width; the one slide width read, GLOCK's 25.5 mm on the G17 and G19 Gen5 (https://eu.glock.com/en/products/pistols/g17-gen5), applied",
    true,
  ),
  triggerReach: AutoMovieArchetypeBand.metres(
    0.07,
    0.074,
    `${HANDGUN_TRIGGER_SOURCE}: SIG SAUER publishes no trigger distance; the GLOCKs' read range applied`,
    true,
  ),
  triggerTravel: AutoMovieArchetypeBand.metres(
    0.0125,
    0.0125,
    `${HANDGUN_TRIGGER_SOURCE}: no Gen5 or SIG SAUER figure is published; the Gen4 figure applied`,
    true,
  ),
  gripDepth: AutoMovieArchetypeBand.metres(
    0.048,
    0.055,
    `grip depth from front strap to backstrap, ${HANDGUN_UNPUBLISHED_SOURCE}`,
    true,
  ),
  muzzleVelocity: AutoMovieArchetypeBand.of(
    "m/s",
    1198 * AutoMovieArchetypeUnits.FOOT,
    1198 * AutoMovieArchetypeUnits.FOOT,
    "SIG SAUER's 9mm +P 124 gr Elite Ball M17 FMJ, 1,198 fps from its 4.0 in test barrel (https://www.sigsauer.com/9mm-p-124gr-elite-ball-m17-fmj-box-50.html); the GLOCKs' borrowed from it because GLOCK publishes no velocity (searched: GLOCK's product pages and Gen4 guide; records-firearms-rifles.md)",
    true,
  ),
  lockTime: FIREARM_BORROWED,
};
