import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { humanHeadVaultVaultPower } from "./humanHeadVaultVaultPower";

/**
 * Estimate the vault exponent from both full cranial calipers. A
 * horizontal slice at the glabella can miss the posterior extremum
 * of the oblique tape. The shorter chord then overfills the fixed
 * lower wall before the upper vault can close the actual tape.
 *
 * @param plan The layout, its `vault` not yet solved.
 * @returns The bounded exponent of that retained proxy.
 */
export function humanHeadVaultClosing(plan: IAutoMovieHumanHeadLayout): number {
  return humanHeadVaultVaultPower(
    plan.length,
    plan.breadth,
    plan.tape,
  );
}
