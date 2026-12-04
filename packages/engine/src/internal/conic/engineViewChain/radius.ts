import type { IAutoMovieViewChain } from "@automovie/interface";

import { read } from "./read";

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
