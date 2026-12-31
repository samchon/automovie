import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBound,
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
  measure: ReturnType<typeof AutoMovieKinematicsMotionBounding.prepare> = AutoMovieKinematicsMotionBounding.prepare(motion),
): ILinkGaps {
  const bounds = measure({
    interval,
    bodies: Int32Array.from(bodies),
    links: true,
  });
  const boxes = new Map<number, Map<number, IAutoMovieStagedBound>>();
  for (const bound of bounds.value) {
    let row = boxes.get(bound.body);
    if (!row) {
      row = new Map();
      boxes.set(bound.body, row);
    }
    row.set(bound.link, bound);
  }
  const hasTerrain = createTerrainLookup(motion.bodies);
  const box = (body: number, link: number) => boxes.get(body)?.get(link);
  function gap(a: number, linkA: number, b: number, linkB: number): number {
    return boxGap(
      box(a, linkA),
      box(b, linkB),
      hasTerrain(a, linkA),
      hasTerrain(b, linkB),
    );
  }
  return Object.assign(gap, { box, hasTerrain });
}

interface ILinkGaps {
  (a: number, linkA: number, b: number, linkB: number): number;
  readonly box: (body: number, link: number) => IAutoMovieStagedBound | undefined;
  readonly hasTerrain: ReturnType<typeof createTerrainLookup>;
}
