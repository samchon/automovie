import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { insertHumanReliefCourses } from "./insertHumanReliefCourses";
import { placeHumanRails } from "./placeHumanRails";

/**
 * Span the free phalanges between a shared web and the nail bank.
 *
 * Keep the dorsal expansion, ventral crease and distal joint on their
 * own sections. Split the original courses at the two contacts of each
 * oval without moving the web, the nail bank or their angular phase.
 */
export function layHumanDigitRails(
  sketch: IHumanSkinSketch, places: readonly number[], start: number, end: number,
  count: number, bed: boolean, extensor?: IHumanSkinSketch, crease?: IHumanSkinSketch,
) {
  const stations = sketch.digitStations;
  const marks: Map<number, string> = new Map();
  const last: number = bed ? count + 1 : count;
  const anchors: [number, number][] = [[0, start]];
  const add = (index: number, place: number | undefined, name: string): void => {
    const [previous, low] = anchors.at(-1)!;
    if (index <= previous || place === undefined || place <= low || place >= end) return;
    anchors.push([index, place]);
    marks.set(index, name);
  };
  add(2, stations?.girth, "girth");
  if (stations && stations.joints.length > 1)
    add(Math.floor((count - 1) / 2), stations.joints[0], "intermediate");
  add(last - 4, extensor?.relief?.place, "extensor");
  add(last - 3, crease?.relief?.place, "crease");
  add(last - 2, stations?.joints.at(-1), "distal");
  anchors.push([last, end]);
  const original = placeHumanRails(places, anchors);
  const { courses, features } = insertHumanReliefCourses(places, original, 2, last, extensor, crease);
  const rows = Float64Array.from(courses, ({ row }) => row);
  const progress = Float64Array.from(courses, ({ index }) => Math.min(1, index / count));
  const landmarks = new Map<number, string>();
  for (const [index, mark] of marks) {
    if (mark !== "extensor" && mark !== "crease") landmarks.set(original[index]!, mark);
  }
  return { rows, progress, marks: landmarks, features };
}
