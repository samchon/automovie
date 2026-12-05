import type { IAutoMovieViewChain } from "@automovie/interface";

import { read } from "./read";

/**
 * Read the chain's radius at a phase, in millimetres.
 *
 * Throws for a faulted chain or a ray meeting no admitted arc point; `read` is
 * the nullable reading.
 */
export function radius(
  section: IAutoMovieViewChain.ISection,
  phi: number,
): number {
  const at: IAutoMovieViewChain.IRead | null = read(section, phi);
  if (at === null)
    throw new Error(
      section.fault !== null
        ? `View chain faulted (${section.fault}) and has no radius at phase ${phi}`
        : `View chain has no admitted arc point at phase ${phi}`,
    );
  return Math.hypot(...at.point);
}
