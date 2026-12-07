import type { AutoMovieHumanF1LipsLaw } from "../../../generation/AutoMovieHumanF1LipsLaw";

/** The lips' line's height at a station: level at the median, the corner `fall` lower, a parabola between (declared). */
export function humanF1LipsLawLine(mouth: AutoMovieHumanF1LipsLaw.IMouth, s: number): number {
  const t: number = Math.min(1, Math.abs((2 * s) / mouth.width));
  return -mouth.fall * t * t;
}
