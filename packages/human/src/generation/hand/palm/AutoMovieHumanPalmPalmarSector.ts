import type { IAutoMovieHumanPalmPalmarSector } from "@automovie/interface";

import { HUMAN_PALM_PALMAR_SECTOR_PAD_SHARE } from "../../../internal/hand/palm-palmar-sector/HUMAN_PALM_PALMAR_SECTOR_PAD_SHARE";
import { humanPalmPalmarSectorArc } from "../../../internal/hand/palm-palmar-sector/humanPalmPalmarSectorArc";

/**
 * The palm's palmar sector: the thick skin over the palmar aponeurosis, from
 * the distal wrist crease to the webs' palmar crests, between the thenar and
 * hypothenar eminences, its own piece with the aponeurosis plane's axis.
 *
 * In a section square to the hand the palmar sector is the arc of a
 * superellipse-free ellipse below the bones: its centre on the hand's
 * midline, its half width the distance between the sector's two side guides
 * (the radial side line at the thenar crease and the ulnar side line), and
 * its depth the aponeurosis pad's thickness
 * ({@link PAD_SHARE} of the palm's half width). Palmar skin is thick and
 * tied to the aponeurosis (`docs/anatomy/hand.md`, Form), so the arc is flat
 * under the pad and turns up to the side guides, which own its tangent and
 * curvature at both ends (the sector meets the dorsal sector at the side
 * lines G1 and the eminences at the creases G1).
 *
 * `PAD_SHARE` is a CONVENTION: no palmar pad thickness is read in the
 * repository; the palm's palmar depth from the references' horizontal
 * hand sections is the quality phase's measurement.
 */
export namespace AutoMovieHumanPalmPalmarSector {
  /** Pad depth below the bones' palmar line over the palm's half width: a convention. */
  export const PAD_SHARE = HUMAN_PALM_PALMAR_SECTOR_PAD_SHARE;

  /**
   * Points of the sector's arc from the first side guide to the second,
   * a half ellipse through the pad's deepest point.
   *
   * @param input The sector's inputs.
   * @param count Points, at least 2.
   */
  export function arc(
    input: IAutoMovieHumanPalmPalmarSector.IInput,
    count: number,
  ): IAutoMovieHumanPalmPalmarSector.ArcResult {
    return humanPalmPalmarSectorArc(input, count);
  }
}
