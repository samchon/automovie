import type { AutoMovieHumanF1LipsLaw } from "../../../generation/AutoMovieHumanF1LipsLaw";
import { humanF1LipsLawLine } from "./humanF1LipsLawLine";

/** The lower vermilion edge's height at a station: the person's lower vermilion height below the line at the median, falling to the line at the corner by a parabola (declared). */
export function humanF1LipsLawLower(mouth: AutoMovieHumanF1LipsLaw.IMouth, s: number): number {
  const t: number = Math.min(1, Math.abs((2 * s) / mouth.width));
  return humanF1LipsLawLine(mouth, s) - mouth.lower * (1 - t * t);
}
