import type {
  IAutoMovieHumanLegCrotchFillet,
  IAutoMovieHumanLegCrotchRoot,
} from "@automovie/interface";

import { HUMAN_LEG_CROTCH_FILLET_CORNER_SHARE } from "../../../internal/leg/leg-crotch-fillet/HUMAN_LEG_CROTCH_FILLET_CORNER_SHARE";
import { HUMAN_LEG_CROTCH_FILLET_FILLET } from "../../../internal/leg/leg-crotch-fillet/HUMAN_LEG_CROTCH_FILLET_FILLET";
import { HUMAN_LEG_CROTCH_FILLET_SLIT } from "../../../internal/leg/leg-crotch-fillet/HUMAN_LEG_CROTCH_FILLET_SLIT";
import { humanLegCrotchFilletOf } from "../../../internal/leg/leg-crotch-fillet/humanLegCrotchFilletOf";

/**
 * The crotch ring the leg starts on, rounded.
 *
 * The ring the leg takes is the trunk's arc closed by the slit between the
 * thighs, so it has a corner at each pinch. Each corner is a cubic Hermite
 * fillet whose sides run the root's corner size along the arc and the slit, so
 * the leg's own sections never keep the root's corner. The trunk's first and
 * second station derivatives are carried round the loop: the arc's own, a
 * linear run along each fillet, and the pinches' on the slit, on the midline.
 * The loop is read at the leg's phases about the ring's centre.
 */
export namespace AutoMovieHumanLegCrotchFillet {
  /** Largest share of the slit or the arc a corner may take. */
  export const CORNER_SHARE = HUMAN_LEG_CROTCH_FILLET_CORNER_SHARE;

  /** Samples of a fillet. */
  export const FILLET = HUMAN_LEG_CROTCH_FILLET_FILLET;

  /** Samples of the slit. */
  export const SLIT = HUMAN_LEG_CROTCH_FILLET_SLIT;

  /**
   * The ring, rounded, at the leg's phases.
   *
   * @param root The crotch ring the leg takes.
   */
  export function of(
    root: IAutoMovieHumanLegCrotchRoot.IRoot,
  ): IAutoMovieHumanLegCrotchFillet.ILoop {
    return humanLegCrotchFilletOf(root);
  }
}
