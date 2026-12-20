import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanHeadSection } from "@automovie/interface";

import { humanHeadMathLame } from "../head-math/humanHeadMathLame";

/**
 * The cranium's gauge at a point of a section's plane: the super-ellipse of
 * its front and back half-lengths, half width and exponent, the front half
 * tapered by the section's `taper`. One gauge serves the cranium alone and
 * the cranium joined to the face.
 *
 * @param section The section's measures.
 * @param x Forward place in the section's plane, mm.
 * @param z Lateral place, mm.
 * @returns The Lame gauge, 1 on the outline.
 */
export function humanHeadVaultGauge(
  section: IAutoMovieHumanHeadSection,
  x: number,
  z: number,
): number {
  const front: boolean = x >= section.axis;
  const u: number =
    (x - section.axis) /
    Math.max(
      1e-6,
      front ? section.crown - section.axis : section.axis - section.back,
    );
  const narrow: number = front
    ? Math.max(
        0.2,
        1 + section.taper * AutoMovieGeometryMath.pow(Math.min(1, u), 3),
      )
    : 1;
  return humanHeadMathLame(u, z / (section.width * narrow), section.powerBack);
}
