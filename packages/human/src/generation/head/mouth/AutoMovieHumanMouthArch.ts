import type {
  IAutoMovieHumanMouthArch,
  IAutoMovieHumanMouthPrior,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { humanMouthArch } from "../../../internal/head/mouth-arch/humanMouthArch";
import { humanMouthArchBeta } from "../../../internal/head/mouth-arch/humanMouthArchBeta";
import { humanMouthArchPlace } from "../../../internal/head/mouth-arch/humanMouthArchPlace";

/**
 * The dental arch of the mouth: the beta curve through one quadrant's contact
 * points (Braun et al. 1998), sized so its half length is the quadrant's arch
 * perimeter, the sum of its crown widths, and its first molars stand the
 * adult intermolar width apart, and the teeth of a jaw placed between their
 * contacts on it in the mouth's frame (calibration millimetres, forward +X,
 * up +Y, right +Z).
 *
 * The arch is a plan curve: lateral place against depth forward of the line
 * through its ends. Its arc length has no closed form, so lengths along it are
 * walked in fine chords; 2000 chords over the half width keep the walk's error
 * under a micrometre for arches of a few centimetres.
 */
export namespace AutoMovieHumanMouthArch {
  /**
   * The upper arch through the contact points: its half length is the
   * quadrant's arch perimeter, the sum of its crown widths, and its first
   * molars' mesiobuccal cusps, a quarter of the molar past its mesial contact
   * and a quarter of its depth outside the curve, stand the adult intermolar
   * width apart. Two conditions fix width and depth. For a fixed depth/width
   * ratio every sampled chord scales with width, so its unit-width length fixes
   * width directly. Bisection retains the original ratio interval, up to 60
   * iterations and 2000-chord cusp walk.
   *
   * @param teeth One quadrant's crowns from the central incisor back.
   * @returns The arch.
   */
  export function arch(
    teeth: readonly IAutoMovieHumanMouthPrior.ITooth[],
  ): IAutoMovieHumanMouthArch.IArch {
    return humanMouthArch(teeth);
  }

  /**
   * Teeth of one jaw, both sides, between contact points on the upper arch
   * inset by an offset. Each contact stands the widths before it along the
   * curve. Each crown's widest section holds the middle of the chord between
   * its two contacts, as wide as stands it tangent, half the closed film off,
   * to the plane it shares with each neighbour, normal to the arch at their
   * contact; the crown leans labially about that section.
   *
   * @param crowns The jaw's quadrant crowns from the central incisor back.
   * @param upper The upper arch.
   * @param inset Inward offset of this jaw's contact curve from the upper's,
   *   mm (the overjet for the lower).
   * @param start Forward place of the upper arch's front, mm.
   * @param edge The upper incisal edge `[x, y]`, mm.
   * @param cant Slope of the occlusal plane, rise per millimetre backward.
   * @param jaw Which jaw.
   * @returns The jaw's teeth, the right (+Z) side first.
   */
  export function place(
    crowns: readonly IAutoMovieHumanMouthPrior.ITooth[],
    upper: IAutoMovieHumanMouthArch.IArch,
    inset: number,
    start: number,
    edge: IAutoMovieHumanMouthArch.PlaceEdge,
    cant: number,
    jaw: "upper" | "lower",
  ): IAutoMovieHumanToothPlacement[] {
    return humanMouthArchPlace(crowns, upper, inset, start, edge, cant, jaw);
  }

  /**
   * Depth of the beta arch in plan at a lateral place, mm.
   *
   * @param a The arch.
   * @param lateral Lateral place from the midline, mm.
   */
  export function beta(
    a: IAutoMovieHumanMouthArch.IArch,
    lateral: number,
  ): number {
    return humanMouthArchBeta(a, lateral);
  }
}
