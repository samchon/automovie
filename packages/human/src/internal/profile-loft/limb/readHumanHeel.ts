import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_MEASURE_RANGES } from "../../measure-landmarks/HUMAN_MEASURE_RANGES";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { spanHumanHeel } from "./spanHumanHeel";

/**
 * Greatest level breadth of a standing left heel behind the ankle, in millimetres, as the survey takes it.
 *
 * The jaws close square to the long axis of the foot. That axis runs to the middle between the heads of the first and the fifth metatarsal,
 * and the bone of the foot to the head of the second. A heel that stands out more on its outer side is broader between these jaws than
 * square to its bone.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @returns Null where the skin has no level section behind the ankle.
 */
export function readHumanHeel(
  foot: Pick<IHumanLimbTube, "at" | "reach">, joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  turns: readonly number[],
): {
  breadth: number;
  align(sketch: IHumanSkinSketch, at: IHumanLimbTube["at"], tapes: readonly number[], measure?: (breadth: number) => void): IHumanSkinSketch;
} | null {
  const { between: [low, high] } = HUMAN_MEASURE_RANGES.heelBreadth({ joints });
  const ankle: AutoMovieVector3Tuple = low.point;
  const [x, , z]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(HUMAN_MEASURE_PLANES.ballOfFootCircumference({ joints }).point, ankle);
  const ahead: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit([x, 0, z]);
  if (!ahead) return null;
  const across: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross([0, 1, 0], ahead);
  const { from, to } = foot.reach;
  const end = Math.min(BEHIND, to);
  /** Each point of the skin: across the foot, up, and ahead of the ankle. */
  const project = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const off = AutoMovieGeometrySolidVector.sub(point, ankle);
    return [AutoMovieGeometrySolidVector.dot(off, across), point[1], AutoMovieGeometrySolidVector.dot(off, ahead)];
  };
  const row = (i: number): AutoMovieVector3Tuple[] => {
    const place = from + (end - from) * i / PLACES;
    return turns.map((turn) => project(foot.at(place, turn)));
  };
  // Fit between the straight drawing and the rounded loft. The free row
  // below still lands on the actual edges of the drawing.
  const first = spanHumanHeel(row, PLACES, low.point[1], high.point[1], "fit");
  if (!first) return null;
  return {
    breadth: first.breadth,
    align(sketch, at, tapes, measure) {
      // The medial jaw can end on the ankle plane between two rows.
      // Seat the nearer free row at that crossing on the fitted surface.
      // Keep both end caps and every declared tape where they were.
      const { places, rows } = sketch;
      if (!places) return sketch;
      const stop = places.findIndex((place) => place >= end);
      const heel = rows.slice(0, stop < 0 ? rows.length : stop + 1)
        .map((points) => points.map(project));
      const widest = spanHumanHeel((i) => heel[i]!, heel.length - 1, low.point[1], high.point[1]);
      if (!widest) return sketch;
      let before: number | undefined;
      for (const [i, points] of heel.entries()) {
        const after = medial(points, widest.height);
        if (before !== undefined && before < 0 && after !== undefined && after >= 0) {
          const weight = -before / (after - before);
          const index = weight < 0.5 ? i - 1 : i;
          if (index === 0 || index === rows.length - 1 || tapes.includes(places[index]!)) break;
          const place = places[i - 1]! + weight * (places[i]! - places[i - 1]!);
          const next = places.slice();
          const drawn = rows.slice();
          next[index] = place;
          drawn[index] = turns.map((turn) => at(place, turn));
          if (measure) {
            // The jaw may move along the new section. Feed the fit
            // the breadth of the returned drawing, including that row.
            heel[index] = drawn[index]!.map(project);
            const aligned = spanHumanHeel((j) => heel[j]!, heel.length - 1, low.point[1], high.point[1]);
            if (aligned) measure(aligned.breadth);
          }
          return { ...sketch, rows: drawn, places: next };
        }
        before = after;
      }
      measure?.(widest.breadth);
      return sketch;
    },
  };
}

/** Signed advance of the inside of a level section past the ankle plane. */
function medial(points: readonly AutoMovieVector3Tuple[], height: number): number | undefined {
  let inner = Infinity;
  let ahead: number | undefined;
  let a = points.at(-1)!;
  for (const b of points) {
    if (a[1] < height !== b[1] < height) {
      const t = (height - a[1]) / (b[1] - a[1]);
      const side = a[0] + t * (b[0] - a[0]);
      if (side < inner) {
        inner = side;
        ahead = a[2] + t * (b[2] - a[2]);
      }
    }
    a = b;
  }
  return ahead;
}

/**
 * Place on the foot, in lengths of its bone, up to which a section can still reach behind the ankle. Own: the sections stand within some 10
 * degrees of upright, and the skin above the bone is lower than its length.
 */
const BEHIND: number = 0.4;
/** Intervals along the heel, about 5.5 mm on an adult. Use the drawing's own bearings. */
const PLACES: number = 28;
