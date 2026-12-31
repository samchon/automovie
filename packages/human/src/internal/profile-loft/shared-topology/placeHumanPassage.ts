import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanJoinSite } from "../face/IHumanJoinSite";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { findRowByPlace } from "./findRowByPlace";
import { prepareHumanSectionCentres } from "./prepareHumanSectionCentres";
import { readHumanJoinWall } from "./readHumanJoinWall";
import { sampleSketchStation } from "./sampleSketchStation";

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
): (row: number, k: number) => IHumanJoinSite {
  const centreAt = prepareHumanSectionCentres(cutter, right);
  return (row, k) => {
    const course = courses[row]!;
    const site: IHumanJoinSite = course[k]!;
    if (!sections) return site;
    const { point, station } = site;
    const source = cutter.places ? findRowByPlace(cutter.places, station) : station;
    const centre: AutoMovieVector3Tuple = centreAt(source);
    const wall = readHumanJoinWall(sections, centre, point, name);
    if (!wall) return site;
    const n = course.length;
    const displacement = 2 * AutoMovieGeometrySolidVector.distance(point, wall.point);
    for (const guard of [
      course[(k + n - 1) % n], course[(k + 1) % n], courses[row - 1]?.[k], courses[row + 1]?.[k],
    ]) if (guard && displacement >= AutoMovieGeometrySolidVector.distance(point, guard.point)) return site;
    const reading = wall.reading;
    return {
      point: wall.point, share: reading.share,
      station: cutter.places ? sampleSketchStation(cutter.places, reading.station) : reading.station,
    };
  };
}
