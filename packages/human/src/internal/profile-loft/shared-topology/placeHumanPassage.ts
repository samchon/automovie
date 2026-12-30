import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanJoinSite } from "../face/intersectHumanSkinStrip";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { findRowByPlace } from "./findRowByPlace";
import { readHumanJoinWall } from "./readHumanJoinWall";
import { sketchRingCenter } from "./sketchRingCenter";

/**
 * Start inside a nostril or ear canal and follow the first cut wall.
 * Near an opening a radius can escape through the mouth of the cutter.
 * Reject a different wall and leave that guide for the rim-normal fit.
 * Read all guards on the original courses so adjacent corrections cannot
 * move an interval or change the answer with traversal order.
 */
export function placeHumanPassage(
  sections: IHumanJoinSections | undefined, cutter: IHumanSkinSketch, name: string,
  right: boolean, courses: readonly (readonly IHumanJoinSite[])[],
): (row: number, k: number) => AutoMovieVector3Tuple {
  const centres = new Map<number, AutoMovieVector3Tuple>();
  return (row, k) => {
    const course = courses[row]!;
    const { point, station } = course[k]!;
    if (!sections) return point;
    const source = cutter.places ? findRowByPlace(cutter.places, station) : station;
    let centre = centres.get(source);
    if (!centre) {
      centre = sketchRingCenter(cutter, source, right);
      centres.set(source, centre);
    }
    const wall = readHumanJoinWall(sections, centre, point, name);
    if (!wall) return point;
    const n = course.length;
    const displacement = 2 * V.distance(point, wall.point);
    for (const guard of [
      course[(k + n - 1) % n], course[(k + 1) % n], courses[row - 1]?.[k], courses[row + 1]?.[k],
    ]) if (guard && displacement >= V.distance(point, guard.point)) return point;
    return wall.point;
  };
}
