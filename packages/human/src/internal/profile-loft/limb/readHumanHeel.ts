import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_MEASURE_RANGES } from "../../measure-landmarks/HUMAN_MEASURE_RANGES";
import type { IHumanLimbTube } from "./IHumanLimbTube";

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
): number | null {
  const { between: [low, high] } = HUMAN_MEASURE_RANGES.heelBreadth({ joints });
  const ankle: AutoMovieVector3Tuple = low.point;
  const [x, , z]: AutoMovieVector3Tuple = V.sub(HUMAN_MEASURE_PLANES.ballOfFootCircumference({ joints }).point, ankle);
  const ahead: AutoMovieVector3Tuple | null = V.unit([x, 0, z]);
  if (!ahead) return null;
  const across: AutoMovieVector3Tuple = V.cross([0, 1, 0], ahead);
  const { from, to } = foot.reach;
  /** Each point of the skin: across the foot, up, and ahead of the ankle. */
  const rows: readonly (readonly AutoMovieVector3Tuple[])[] = Array.from({ length: PLACES + 1 }, (_, i) =>
    Array.from({ length: TURNS }, (__, j) => {
      const point: AutoMovieVector3Tuple = foot.at(from + (Math.min(BEHIND, to) - from) * i / PLACES, 360 * j / TURNS);
      const off: AutoMovieVector3Tuple = V.sub(point, ankle);
      return [V.dot(off, across), point[1], V.dot(off, ahead)];
    }));
  let most: number | null = null;
  for (let step: number = 0; step <= LEVELS; ++step) {
    const level: number = low.point[1] + (high.point[1] - low.point[1]) * step / LEVELS;
    let [inner, outer]: [number, number] = [Infinity, -Infinity];
    const take = (way: number): void => {
      [inner, outer] = [Math.min(inner, way), Math.max(outer, way)];
    };
    for (let i: number = 1; i <= PLACES; ++i)
      for (let j: number = 0; j < TURNS; ++j) {
        const next: number = (j + 1) % TURNS;
        const cell: readonly AutoMovieVector3Tuple[] = [rows[i - 1]![j]!, rows[i - 1]![next]!, rows[i]![next]!, rows[i]![j]!];
        const cut: AutoMovieVector3Tuple[] = cell.flatMap((a, k): AutoMovieVector3Tuple[] => {
          const b: AutoMovieVector3Tuple = cell[(k + 1) % cell.length]!;
          return a[1] < level === b[1] < level ? [] : [V.add(a, V.scale(V.sub(b, a), (level - a[1]) / (b[1] - a[1])))];
        });
        for (const [k, a] of cut.entries()) {
          if (a[2] <= 0) take(a[0]);
          // The outline ends in the plane through the ankle, so the reading does not jump from one point of the grid to the next.
          const b: AutoMovieVector3Tuple = cut[(k + 1) % cut.length]!;
          if (a[2] < 0 !== b[2] < 0) take(a[0] + (b[0] - a[0]) * a[2] / (a[2] - b[2]));
        }
      }
    if (outer > inner) most = Math.max(most ?? 0, outer - inner);
  }
  return most;
}

/**
 * Place on the foot, in lengths of its bone, up to which a section can still reach behind the ankle. Own: the sections stand within some 10
 * degrees of upright, and the skin above the bone is lower than its length.
 */
const BEHIND: number = 0.4;
/** Intervals along the heel and round it, about 4 mm on an adult. */
const PLACES: number = 28;
const TURNS: number = 72;
/** Intervals between the ends of the range, about 2 mm on an adult. Near its greatest the breadth of a heavy man changes by 0.5 mm over 3.5. */
const LEVELS: number = 12;
