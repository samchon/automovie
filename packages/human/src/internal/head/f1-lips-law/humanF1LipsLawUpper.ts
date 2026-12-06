import type { AutoMovieHumanF1LipsLaw } from "../../../generation/AutoMovieHumanF1LipsLaw";
import { HUMAN_F1_LIPS_LAW_CREST_SHARE } from "./HUMAN_F1_LIPS_LAW_CREST_SHARE";
import { humanF1LipsLawLine } from "./humanF1LipsLawLine";

/**
 * The upper vermilion edge's height at a station. At the median it is the person's upper vermilion height above the line; it rises to
 * `(1 + bow)` times that at the crest by `1 - (1 - t^2)^2`, level at both the median and the crest, and from the crest it falls to the
 * lips' line at the corner by a parabola level at the crest (both declared).
 */
export function humanF1LipsLawUpper(mouth: AutoMovieHumanF1LipsLaw.IMouth, s: number): number {
  const half: number = mouth.width / 2;
  const crest: number = HUMAN_F1_LIPS_LAW_CREST_SHARE * mouth.width;
  const x: number = Math.min(half, Math.abs(s));
  if (x <= crest) {
    const t: number = x / crest;
    return humanF1LipsLawLine(mouth, x) + mouth.upper * (1 + mouth.bow * (1 - (1 - t * t) ** 2));
  }
  const u: number = (x - crest) / (half - crest);
  return humanF1LipsLawLine(mouth, x) + mouth.upper * (1 + mouth.bow) * (1 - u * u);
}
