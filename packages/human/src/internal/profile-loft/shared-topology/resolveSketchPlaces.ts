import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_TRUNK_FORM } from "../limb/HUMAN_TRUNK_FORM";

const NOTCH: number = HUMAN_TRUNK_FORM.stations.find(
  ({ level }) => level === "suprasternale",
)!.place;

/** Address suprasternale notch stations identically to `composeHumanSkin`. */
export function resolveSketchPlaces(sketch: IHumanSkinSketch): readonly number[] {
  const { places, suprasternale: notch } = sketch;
  if (!places) {
    const n: number = sketch.rows.length;
    const out: number[] = new Array<number>(n);
    for (let r: number = 0; r < n; ++r) out[r] = r;
    return out;
  }
  if (notch === undefined) return places;
  const low: number = Math.floor(NOTCH);
  const high: number = low + 1;
  return places.map((place) => {
    if (
      notch <= low ||
      notch >= high ||
      notch === NOTCH ||
      place <= low ||
      place >= high
    ) {
      return place;
    }
    if (place === notch) return NOTCH;
    const end: number = place < notch ? low : high;
    return end + ((place - end) / (notch - end)) * (NOTCH - end);
  });
}
