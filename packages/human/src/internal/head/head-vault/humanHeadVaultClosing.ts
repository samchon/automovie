import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { humanHeadVaultCranialBack } from "./humanHeadVaultCranialBack";
import { humanHeadVaultVaultPower } from "./humanHeadVaultVaultPower";

/**
 * The vault's exponent for a layout: the super-ellipse through the glabella
 * and the cranium's back at the glabella's height, as wide as the head's
 * breadth. This retained horizontal Lame proxy precedes conic-quarter
 * conversion and is not the public oblique maximum-tape closure.
 *
 * @param plan The layout, its `vault` not yet solved.
 * @returns The bounded exponent of that retained proxy.
 */
export function humanHeadVaultClosing(plan: IAutoMovieHumanHeadLayout): number {
  const g: number = plan.landmarks.glabella[1];

  return humanHeadVaultVaultPower(
    plan.length / 2 + humanHeadVaultCranialBack(plan, g),
    plan.breadth,
    plan.tape,
  );
}
