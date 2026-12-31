import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import { DIGIT_EXIT } from "./shared-topology/DIGIT_EXIT";
import { readDigitSection } from "./shared-topology/readDigitSection";
import { readHumanWeb } from "./shared-topology/readHumanWeb";

/**
 * Bound the palm blend by the narrowest web at the free shafts. Project the
 * facing walls across each pair of shafts. Staggered knuckles and different
 * phalanx lengths separate the sections along the fingers as well. That
 * component gives the web no extra space. A measured overlap leaves no room
 * to round.
 */
export function measureHumanFingerGap(fingers: readonly IHumanSkinSketch[]): number {
  const sections = fingers.map((finger) => {
    const { places } = finger;
    if (!places || places[0]! > DIGIT_EXIT || places[places.length - 1]! < DIGIT_EXIT) return;
    return readDigitSection(finger, false);
  });
  let gap = Infinity;
  for (let i = 1; i < sections.length; ++i) {
    const a = sections[i - 1];
    const b = sections[i];
    if (a && b) gap = Math.min(gap, readHumanWeb(a, b)?.gap ?? Infinity);
  }
  return Math.max(0, gap);
}
