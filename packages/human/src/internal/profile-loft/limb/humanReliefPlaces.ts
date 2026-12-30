import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_RELIEF_SECTIONS } from "./HUMAN_RELIEF_SECTIONS";
import type { HumanReliefSpan } from "./HumanReliefSpan";

/** Put the crest and both axial crossings of each relief on its host loft. */
export function humanReliefPlaces(...features: readonly (IHumanSkinSketch | HumanReliefSpan)[]): number[] {
  const places: number[] = [];
  for (const feature of features) {
    for (const [i, section] of HUMAN_RELIEF_SECTIONS.entries()) {
      if (!section.contact && section.along !== 0) continue;
      if ("rows" in feature) {
        if (feature.relief && feature.places) places.push(feature.places[i]!);
      } else places.push(section.place(feature));
    }
  }
  return places;
}
