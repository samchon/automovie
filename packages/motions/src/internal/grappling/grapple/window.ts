import type { IAutoMovieMotionHumanGrapple } from "@automovie/interface";

import type { IWindow as IGrappleWindow } from "./IWindow";
import { is as grappleSumoIs } from "../../floor-support/recovery/grapple-sumo/is";
import { window as grappleSumoWindow } from "../../floor-support/recovery/grapple-sumo/window";
import { SHOULDER_ENTRY as GRAPPLE_STANCES_SHOULDER_ENTRY } from "../../floor-support/recovery/grapple-stances/SHOULDER_ENTRY";

/**
 * Timing of the visible partner contact relative to the shared floor
 * transfer.
 */
export function window(p: IAutoMovieMotionHumanGrapple.IParams): IGrappleWindow {
  if (grappleSumoIs(p.kind)) return grappleSumoWindow();
  // A thigh contact is staged at the lowered entry. The upright approach's grip
  // window leaves its target below the available shoulder-to-wrist reach.
  if (p.kind === "singleLeg" || p.kind === "doubleLeg")
    return { reach: 0.19, take: 0.36, release: 0.4, rest: 0.55 };
  if (p.outcome === "denied")
    return { reach: 0.04, take: 0.22, release: 0.3, rest: 0.47 };
  switch (p.kind) {
    case "judoHold":
    case "wrestlingFall":
    case "guardPass":
      return { reach: 0.72, take: 0.84, release: 0.9, rest: 0.99 };
    case "grecoRoman":
    case "mmaReset":
      return { reach: 0.03, take: 0.17, release: 0.37, rest: 0.55 };
    case "seoiNage":
      return {
        reach: 0.01,
        take: 0.155,
        release: GRAPPLE_STANCES_SHOULDER_ENTRY,
        rest: 0.42,
      };
    case "oGoshi":
    case "oSotoGari":
    case "deAshiHarai":
    default:
      return { reach: 0.02, take: 0.15, release: 0.23, rest: 0.48 };
  }
}
