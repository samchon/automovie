import type { HumanReliefSpan } from "./HumanReliefSpan";
import { turnHumanSection } from "./turnHumanSection";

/** Two arcs of an oval share one transverse coordinate on the host. */
interface IOrdinate {
  readonly across: number;
  readonly depth: number;
  readonly outer: number;
  readonly inner: number;
}

interface ISection {
  readonly along: number;
  place(span: HumanReliefSpan): number;
  readonly contact: boolean;
  readonly profile: readonly IOrdinate[];
}

/**
 * Closed 2D profiles in units of angular half width and relief height.
 *
 * The buried axis is two heights behind the surface and each section
 * reaches three heights at full span. The two contacts on the central
 * meridian therefore have radius 2/3 and abscissa ±sqrt(5)/3. Keep
 * them as actual sections, including where a hollow enters from air.
 * Five chords per quadrant give an 18 degree step around the oval.
 */
export const HUMAN_RELIEF_SECTIONS: readonly ISection[] = Array.from({ length: 11 }, (_, i) => {
  const step: number = i - 5;
  const contact: boolean = Math.abs(step) === 3;
  const { cos, sin } = turnHumanSection(15 * step);
  const along: number = contact ? Math.sign(step) * Math.sqrt(5) / 3 : sin;
  const radius: number = contact ? 2 / 3 : cos;
  const profile: IOrdinate[] = [];
  for (let j = -5; j <= 5; ++j) {
    const phase = turnHumanSection(18 * j);
    profile.push({
      across: radius * phase.sin,
      depth: Math.abs(j) === 5 ? 0 : 3 * radius * phase.cos,
      outer: (j + 20) % 20,
      inner: 10 - j,
    });
  }
  return {
    along, contact, profile,
    place: ([from, to, crest]: HumanReliefSpan): number => {
      if (crest === undefined || !(from < crest && crest < to))
        return from + (to - from) * (1 + along) / 2;
      // Map -1, 0 and 1 to the first pole, the anatomical mark and
      // the last pole. A single fractional linear map keeps positive
      // speed and one tangent through the crest on unequal spans.
      const left = crest - from;
      const right = to - crest;
      return crest + 2 * left * right * along / (left + right + (left - right) * along);
    },
  };
});
