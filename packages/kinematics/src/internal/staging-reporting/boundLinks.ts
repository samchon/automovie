import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionBounding } from "../../services/AutoMovieKinematicsMotionBounding";
import { boxGap } from "../staged-motion/boxGap";
import { createTerrainLookup } from "../staged-motion/createTerrainLookup";

/**
 * Bound how near two links or two whole bodies can come over a time, from the boxes that they
 * do not leave.
 *
 * A pair whose boxes are apart needs no proof. Where no box is known nothing is left out, so
 * the distance is then 0.
 *
 * @returns The least distance of two of them. A link of -1 is its whole body.
 */
export function boundLinks(
  motion: IAutoMovieStagedMotion,
  bodies: readonly number[],
  interval: IAutoMovieMotionInterval,
): (a: number, linkA: number, b: number, linkB: number) => number {
  const bounds = AutoMovieKinematicsMotionBounding.bound({
    motion,
    interval,
    bodies: Int32Array.from(bodies),
    links: true,
  });
  const boxes = new Map(
    bounds.value.map((bound) => [`${bound.body}.${bound.link}`, bound]),
  );
  const hasTerrain = createTerrainLookup(motion.bodies);
  return (a, linkA, b, linkB) =>
    boxGap(
      boxes.get(`${a}.${linkA}`),
      boxes.get(`${b}.${linkB}`),
      hasTerrain(a, linkA),
      hasTerrain(b, linkB),
    );
}
