import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionBounding } from "../../services/AutoMovieKinematicsMotionBounding";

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
  return (a, linkA, b, linkB) => {
    const [one, other] = [
      boxes.get(`${a}.${linkA}`),
      boxes.get(`${b}.${linkB}`),
    ];
    if (!one || !other) return 0;
    const gap = (axis: "x" | "y" | "z"): number => Math.max(
      0,
      one.least[axis] - other.most[axis],
      other.least[axis] - one.most[axis],
    );
    const x: number = gap("x");
    const y: number = gap("y");
    const z: number = gap("z");
    return Math.sqrt(x * x + y * y + z * z);
  };
}
