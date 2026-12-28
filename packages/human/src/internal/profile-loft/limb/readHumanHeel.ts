import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_MEASURE_RANGES } from "../../measure-landmarks/HUMAN_MEASURE_RANGES";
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
): number | null {
  const { between: [low, high] } = HUMAN_MEASURE_RANGES.heelBreadth({ joints });
  const ankle: AutoMovieVector3Tuple = low.point;
  const [x, , z]: AutoMovieVector3Tuple = V.sub(HUMAN_MEASURE_PLANES.ballOfFootCircumference({ joints }).point, ankle);
  const ahead: AutoMovieVector3Tuple | null = V.unit([x, 0, z]);
  if (!ahead) return null;
  const across: AutoMovieVector3Tuple = V.cross([0, 1, 0], ahead);
  const { from, to } = foot.reach;
  const end = Math.min(BEHIND, to);
  /** Each point of the skin: across the foot, up, and ahead of the ankle. */
  const row = (i: number): AutoMovieVector3Tuple[] => {
    const place = from + (end - from) * i / PLACES;
    return Array.from({ length: TURNS }, (_, j) => {
      const point = foot.at(place, 360 * j / TURNS);
      const off = V.sub(point, ankle);
      return [V.dot(off, across), point[1], V.dot(off, ahead)];
    });
  };
  return spanHumanHeel(row, PLACES, low.point[1], high.point[1]);
}

/**
 * Place on the foot, in lengths of its bone, up to which a section can still reach behind the ankle. Own: the sections stand within some 10
 * degrees of upright, and the skin above the bone is lower than its length.
 */
const BEHIND: number = 0.4;
/** Intervals along the heel and round it, about 4 mm on an adult. */
const PLACES: number = 28;
const TURNS: number = 72;
