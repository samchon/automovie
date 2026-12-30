import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { readHumanJoinWall } from "./readHumanJoinWall";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";
import { sketchRingCenter } from "./sketchRingCenter";

/**
 * Follow the first wall of a radial section along an anatomical
 * generator. Travel away from the buried end, stopping before the next
 * measured tape. A wall beyond an air interval cannot cover the join.
 */
export function traceHumanExposure(
  sections: IHumanJoinSections, sketch: IHumanSkinSketch, owner: string,
  covers: readonly string[], right: boolean, guardName?: string,
): (column: number, start: number, guard: number) => number | undefined {
  const centres: Map<number, AutoMovieVector3Tuple> = new Map();
  const buf: Float64Array = new Float64Array(3);
  let worst = sections.accuracyMm;
  let finding: number | undefined;
  const probe = (row: number, column: number) => {
    let centre = centres.get(row);
    if (!centre) {
      centre = sketchRingCenter(sketch, row, right);
      centres.set(row, centre);
    }
    sampleSketchInto(sketch, row, column, right, buf, 0);
    const point: AutoMovieVector3Tuple = [buf[0]!, buf[1]!, buf[2]!];
    const wall = readHumanJoinWall(sections, centre, point);
    if (wall) return { point, part: wall.part };
    // A section through a vertex can be singular. Require an outward
    // crossing on the same chart within the physical error budget.
    const direction = V.unit(V.sub(point, centre));
    const hit = sections.field(point);
    if (direction && hit.part === owner && V.dot(hit.normal, direction) > 0) {
      const step = V.scale(direction, sections.accuracyMm);
      if (sections.field(V.sub(point, step)).distance <= 0 && sections.field(V.add(point, step)).distance >= 0)
        return { point, part: owner };
    }
    return { point, part: hit.distance < 0 && hit.part !== owner ? hit.part : undefined };
  };
  return (column, start, guard) => {
    const direction = Math.sign(guard - start);
    let from = start;
    let before = probe(from, column);
    if (before.part === owner) return start;
    while (direction * (guard - from) > 0) {
      if (!before.part || !covers.includes(before.part)) return undefined;
      let to = direction > 0 ? Math.min(guard, Math.floor(from) + 1) : Math.max(guard, Math.ceil(from) - 1);
      let after = probe(to, column);
      if (after.part === owner) {
        // The bracket is contained in one straight ruling. Always
        // return its exposed side, including a contact at a vertex.
        while (to === guard || V.distance(before.point, after.point) > sections.accuracyMm) {
          const middle = (from + to) / 2;
          if (middle === from || middle === to) break;
          const candidate = probe(middle, column);
          if (candidate.part === owner) {
            to = middle;
            after = candidate;
          } else if (candidate.part && covers.includes(candidate.part)) {
            from = middle;
            before = candidate;
          } else return undefined;
        }
        return to === guard ? undefined : to;
      }
      from = to;
      before = after;
    }
    // Only a measured section still buried in its named neighbour is a
    // failed clearance. A detached or ambiguous guide has no such claim.
    if (guardName && before.part && covers.includes(before.part)) {
      const depth = -sections.field(before.point).distance;
      if (depth > worst) {
        worst = depth;
        const station = sketch.places ? sampleSketchStation(sketch.places, guard) : guard;
        finding ??= sections.notes.length;
        sections.notes[finding] = {
          node: owner, contract: `the join clears the ${guardName} section`,
          detail: `At station ${station}, column ${column} remains ${depth} mm inside ${before.part}, limit ${sections.accuracyMm} mm. Retained the measured guide.`,
        };
      }
    }
    return undefined;
  };
}
