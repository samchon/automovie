import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { prepareHumanSectionCentres } from "./prepareHumanSectionCentres";
import { readHumanJoinWall } from "./readHumanJoinWall";
import { sampleSketchInto } from "./sampleSketchInto";
import { sampleSketchStation } from "./sampleSketchStation";

/**
 * Follow the first wall of a radial section along an anatomical
 * generator. Travel away from the buried end, stopping before the next
 * measured tape. A wall beyond an air interval cannot cover the join.
 */
export function traceHumanExposure(
  sections: IHumanJoinSections, sketch: IHumanSkinSketch, owner: string,
  covers: readonly string[], right: boolean, guardName?: string,
): (column: number, start: number, guard: number) => number | undefined {
  const centreAt = prepareHumanSectionCentres(sketch, right);
  const buf: Float64Array = new Float64Array(3);
  let worst = sections.accuracyMm;
  let finding: number | undefined;
  const probe = (row: number, column: number) => {
    const centre: AutoMovieVector3Tuple = centreAt(row);
    sampleSketchInto(sketch, row, column, right, buf, 0);
    const point: AutoMovieVector3Tuple = [buf[0]!, buf[1]!, buf[2]!];
    const wall = readHumanJoinWall(sections, centre, point);
    if (wall) return { point, part: wall.part };
    // A section through a vertex can be singular. Require an outward
    // crossing on the same chart within the physical error budget.
    const direction = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(point, centre));
    const hit = sections.field(point);
    if (direction && hit.part === owner && AutoMovieGeometrySolidVector.dot(hit.normal, direction) > 0) {
      const step = AutoMovieGeometrySolidVector.scale(direction, sections.accuracyMm);
      if (sections.field(AutoMovieGeometrySolidVector.sub(point, step)).distance < 0 && sections.field(AutoMovieGeometrySolidVector.add(point, step)).distance > 0)
        return { point, part: owner };
    }
    return { point, part: hit.distance < 0 && hit.part !== owner ? hit.part : undefined };
  };
  // A detached starting guide need not enter a neighbour. Once buried,
  // however, it must emerge on the same section before its fixed tape.
  // The paired hip rails collect their own list of missed columns.
  function lost(column: number, row: number, point: AutoMovieVector3Tuple): undefined {
    if (guardName) {
      const station: number = sketch.places ? sampleSketchStation(sketch.places, row) : row;
      const hit: ReturnType<typeof sections.field> = sections.field(point);
      sections.notes.push({
        node: owner, contract: `the covered guide exits on ${owner} before the ${guardName} section`,
        detail: `At station ${station}, column ${column}, no signed return was isolated before the tape. The field reads ${hit.distance} mm on ${hit.part} at ${sections.accuracyMm} mm accuracy. Kept the original guide.`,
      });
    }
    return undefined;
  }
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
        while (to === guard || AutoMovieGeometrySolidVector.distance(before.point, after.point) > sections.accuracyMm) {
          const middle = (from + to) / 2;
          if (middle === from || middle === to) break;
          const candidate = probe(middle, column);
          if (candidate.part === owner) {
            to = middle;
            after = candidate;
          } else if (candidate.part && covers.includes(candidate.part)) {
            from = middle;
            before = candidate;
          } else return lost(column, middle, candidate.point);
        }
        return to === guard ? lost(column, to, after.point) : to;
      }
      if (!after.part || !covers.includes(after.part)) return lost(column, to, after.point);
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
