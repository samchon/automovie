import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { humanHeadMathCrownShare } from "../head-math/humanHeadMathCrownShare";

/**
 * The cranium's front apex at a height: the vault's ellipse over the
 * glabella, continued under it by the parabola of the same curvature
 * (`crownShare`), so the apex is C2 through the glabella and recedes at most
 * about one millimetre per millimetre of height down to the nose's base.
 *
 * Under the nasion the cranium owns no skin in front of the face's lateral
 * boundary Z (`AutoMovieHumanHeadSection.brow`), so its front apex only
 * shapes its own flank behind the temple sector. A front that fell from the
 * glabella's place to the zygion's within 33 mm of height (2.3 mm per mm)
 * swept its wide flank across each forward place within a few millimetres
 * of height and cut a 15 mm cliff along the temple, the groove from the eye
 * to the ear.
 */
export function humanHeadVaultCranialFront(
  plan: IAutoMovieHumanHeadLayout,
  y: number,
): number {
  const g: number = plan.landmarks.glabella[1];
  return (
    plan.centre +
    (plan.length / 2) *
      humanHeadMathCrownShare(y, g, plan.vertex - g)
  );
}
