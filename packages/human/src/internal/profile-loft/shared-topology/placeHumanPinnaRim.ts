import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { humanSkinGenerator } from "../face/humanSkinGenerator";
import type { intersectHumanSkinStrip } from "../face/intersectHumanSkinStrip";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { mixPoint } from "./mixPoint";
import { readHumanJoinWall } from "./readHumanJoinWall";

/**
 * Follow the rear face of the pinna to its first contact with the
 * skull. Step back along the skull by the actual blend width. Only
 * the exposed head wall can supply the approach to the auricle.
 */
export function placeHumanPinnaRim(
  sections: IHumanJoinSections, skull: ReturnType<typeof intersectHumanSkinStrip>,
  ear: IHumanSkinSketch, column: number, crest: number, right: boolean,
  guide: AutoMovieVector3Tuple, width: number,
): AutoMovieVector3Tuple {
  const generator = humanSkinGenerator(ear, column);
  const at = (row: number): AutoMovieVector3Tuple => {
    const p = generator(row);
    return right ? [-p[0], p[1], p[2]] : p;
  };
  const last: number = ear.rows.length - (ear.end ? 0 : 1);
  let before = at(crest);
  for (let i = Math.floor(crest) + 1; i <= last; ++i) {
    const after = at(i);
    const hit = skull(before, after);
    if (hit) {
      const distance = AutoMovieGeometrySolidVector.distance(hit.point, guide);
      if (distance <= width) return guide;
      const candidate = mixPoint(hit.point, guide, width / distance);
      const wall = readHumanJoinWall(sections, [0, candidate[1], candidate[2]], candidate);
      if (!wall || wall.part !== "head") return guide;
      // A second wall on the temple must not displace the guide
      // farther than the contact itself.
      return AutoMovieGeometrySolidVector.distance(wall.point, guide) < distance ? wall.point : guide;
    }
    before = after;
  }
  return guide;
}
