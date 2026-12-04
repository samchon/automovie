import type { IMouth } from "./IMouth";
import { CREST_SHARE } from "./CREST_SHARE";
import { line } from "./line";

export function upper(mouth: IMouth, s: number): number {
  const half: number = mouth.width / 2;
  const crest: number = CREST_SHARE * mouth.width;
  const x: number = Math.min(half, Math.abs(s));
  if (x <= crest) {
    const t: number = x / crest;
    return line(mouth, x) + mouth.upper * (1 + mouth.bow * (1 - (1 - t * t) ** 2));
  }
  const u: number = (x - crest) / (half - crest);
  return line(mouth, x) + mouth.upper * (1 + mouth.bow) * (1 - u * u);
}
