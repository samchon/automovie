import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { HANDGUN_TRIGGER_SOURCE } from "./HANDGUN_TRIGGER_SOURCE";
import { HANDGUN_UNPUBLISHED_SOURCE } from "./HANDGUN_UNPUBLISHED_SOURCE";

/**
 * The bands of the dimensions a model leaves, the same for both frames: each
 * drawn only for a model that does not give it.
 */
export const HANDGUN_SHARED: Readonly<
  Record<
    "width" | "triggerReach" | "triggerTravel" | "gripDepth",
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
};
