import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { humanReliefPlaces } from "../limb/humanReliefPlaces";
import { findRowByPlace } from "./findRowByPlace";
import { sampleSketchStation } from "./sampleSketchStation";

/**
 * Split free strips where a raised or recessed drawing crosses its host.
 * A course carries both its address on the source loft and its position
 * in the original strip. Fixed tapes and windows keep their own indices.
 * Only the requested interval need be monotone, so the palm can return
 * behind the forearm without affecting the elbow.
 */
export function insertHumanReliefCourses(
  places: readonly number[], rows: Float64Array, first: number, last: number,
  ...drawings: (IHumanSkinSketch | undefined)[]
) {
  const cuts = new Set<number>();
  const spans: { low: number; high: number; mark: NonNullable<IHumanSkinSketch["relief"]> }[] = [];
  for (const drawing of drawings) {
    if (!drawing?.relief) continue;
    const crest = drawing.relief.place;
    const [a, , b] = humanReliefPlaces(drawing);
    const low = findRowByPlace(places, a ?? crest);
    const high = findRowByPlace(places, b ?? crest);
    spans.push({ low, high, mark: drawing.relief });
    for (const row of [low, high, findRowByPlace(places, crest)])
      if (row > rows[first]! && row < rows[last]!) cuts.add(row);
  }
  const contacts = [...cuts].sort((a, b) => a - b);
  const courses: { row: number; index: number }[] = [];
  const indices = new Int32Array(rows.length);
  for (let i = 0; i < rows.length; ++i) {
    const row = rows[i]!;
    indices[i] = courses.length;
    courses.push({ row, index: i });
    if (i < first || i >= last) continue;
    const next = rows[i + 1]!;
    for (const contact of contacts) {
      if (contact <= row || contact >= next) continue;
      const from = sampleSketchStation(places, row);
      const to = sampleSketchStation(places, next);
      const t = (sampleSketchStation(places, contact) - from) / (to - from);
      if (i + t > i && i + t < i + 1) courses.push({ row: contact, index: i + t });
    }
  }
  // Opposed marks can overlap axially. Follow both meridians through
  // the common span, including on a course introduced by the other one.
  const features = (row: number) => spans.filter(({ low, high }) => row >= low && row <= high)
    .map(({ mark }) => mark);
  return { courses, features, at: (index: number) => indices[index]! };
}
