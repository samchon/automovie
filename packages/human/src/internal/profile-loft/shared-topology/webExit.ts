import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_HAND_WEB } from "../limb/HUMAN_HAND_WEB";
import { DIGIT_EXIT } from "./DIGIT_EXIT";
import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { projectHumanSection } from "./projectHumanSection";
import { readDigitSection } from "./readDigitSection";
import { readHumanWeb } from "./readHumanWeb";
import { resolveHumanSectionWall } from "./resolveHumanSectionWall";

/**
 * The ball can still cover the nominal free section. Walk the two
 * drawings together through the longer metatarsal crest, taking the first transverse
 * valley actually clear of the complete union. Keep the original
 * transverse plane for the two intersections on the ball or palm.
 */
export function webExit(
  builder: HumanQuadManifoldBuilder, sections: IHumanJoinSections | undefined, web: ReturnType<typeof readHumanWeb>,
  a: IHumanSkinSketch, b: IHumanSkinSketch, mirror: boolean, first: string, second: string, width: number,
  release: number,
): ReturnType<typeof readHumanWeb> {
  const suffix: string = mirror ? ".right" : "";
  const belongs = (part: string, name: string): boolean =>
    part === name + suffix || part === name + "Extensor" + suffix || part === name + "Crease" + suffix ||
    part === first + "Web" + suffix;
  const opening = (candidate: ReturnType<typeof readHumanWeb>): ReturnType<typeof readHumanWeb> => {
    if (!candidate) return undefined;
    const { point, across } = candidate;
    if (!sections) return candidate.gap > 0 && builder.clearsWeb(point) ? candidate : undefined;
    const reach = Math.max(width, Math.abs(candidate.gap), sections.accuracyMm);
    const projection = projectHumanSection(sections.field.project, point, across, reach, sections.accuracyMm);
    const walls = projection.boundaries;
    let nearest: number = Infinity;
    let result: ReturnType<typeof readHumanWeb> = undefined;
    for (let k: number = 1; k < walls.length; ++k) {
      const from = walls[k - 1]!;
      const to = walls[k]!;
      if (!from.exit || to.exit || !belongs(from.part, first) || !belongs(to.part, second)) continue;
      if (to.t <= from.t) continue;
      const left = resolveHumanSectionWall(sections, projection, k - 1, point, across, reach);
      if (!left || !belongs(left.part, first)) continue;
      const right = resolveHumanSectionWall(sections, projection, k, point, across, reach);
      if (!right || !belongs(right.part, second) || right.t <= left.t) continue;
      const t: number = (left.t + right.t) / 2;
      if (Math.abs(t) >= nearest) continue;
      const middle: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(across, t));
      if (!builder.clearsWeb(middle)) continue;
      result = { point: middle, across, gap: right.t - left.t };
      nearest = Math.abs(t);
    }
    return result;
  };
  const initial: ReturnType<typeof readHumanWeb> = opening(web);
  if (initial) return initial;
  // The first cleft leaves the interosseous pad at different places
  // on the two bones. The cutter can finish short of that section.
  if (first === "thumb") {
    const gap: ReturnType<typeof readHumanWeb> = opening(readHumanWeb(
      readDigitSection(a, mirror, HUMAN_HAND_WEB.thumb[1]),
      readDigitSection(b, mirror, HUMAN_HAND_WEB.index[1]),
    ));
    if (gap) return gap;
  }
  // A short cutter can stop before the free shaft station to protect
  // an oblique girth tape. Check that station before advancing either
  // drawing. A gap beyond either fixed ring cannot release this web.
  const end: number = Math.min(a.places?.at(-1) ?? Infinity, b.places?.at(-1) ?? Infinity,
    a.digitStations?.girth ?? Infinity, b.digitStations?.girth ?? Infinity,
    Math.max(release, a.profile?.reach.crest?.to ?? 2, b.profile?.reach.crest?.to ?? 2));
  let low: number = Math.min(DIGIT_EXIT, end);
  let lowA = readDigitSection(a, mirror, low);
  let lowB = readDigitSection(b, mirror, low);
  const free: ReturnType<typeof readHumanWeb> = opening(readHumanWeb(lowA, lowB));
  if (free) return free;
  const placesA: readonly number[] = a.places ?? [];
  const placesB: readonly number[] = b.places ?? [];
  let i: number = 0;
  let j: number = 0;
  while (low < end) {
    while (i < placesA.length && placesA[i]! <= low) ++i;
    while (j < placesB.length && placesB[j]! <= low) ++j;
    const place: number = Math.min(placesA[i] ?? end, placesB[j] ?? end,
      low < release ? release : end, low < 2 ? 2 : end, end);
    const left = readDigitSection(a, mirror, place);
    const right = readDigitSection(b, mirror, place);
    let next = opening(readHumanWeb(left, right));
    if (!next) {
      low = place;
      lowA = left;
      lowB = right;
      continue;
    }
    if (!sections) return next;
    // The combined breakpoints delimit straight rulings of both
    // drawings. Bound displacement by their longest chord, including
    // a changing radius on a stationary section centre.
    let span: number = 0;
    for (const [before, high] of [[lowA, left], [lowB, right]] as const) {
      for (let k = 0; k < high.row.length; ++k)
        span = Math.max(span, AutoMovieGeometrySolidVector.distance(before.row[k]!, high.row[k]!));
    }
    let high = place;
    while (span > sections.accuracyMm) {
      const middle = (low + high) / 2;
      if (middle === low || middle === high) break;
      const sample = opening(readHumanWeb(readDigitSection(a, mirror, middle), readDigitSection(b, mirror, middle)));
      if (sample) {
        next = sample;
        high = middle;
      } else low = middle;
      span /= 2;
    }
    return next;
  }
  sections?.notes.push({
    node: first + ".web" + suffix, contract: "each web opens between its own two shafts",
    detail: `No exposed gap between ${first + suffix} and ${second + suffix} through station ${end} with a ${width} mm join. The initial support gap was ${web ? web.gap + " mm" : "undetermined"}.`,
  });
  return undefined;
}
