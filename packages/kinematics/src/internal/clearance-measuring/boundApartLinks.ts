import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieRigSolidGround,
  IAutoMovieStagedBound,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { ISolidSize } from "../staged-motion/ISolidSize";
import { boundMotion } from "../staged-motion/boundMotion";

/**
 * Bound the least distance between two links over an interval using box-only motion bounds
 * (skipping unconsumed velocity, turn, acceleration, spin, and leap outputs while keeping
 * identical `least`/`most` boxes).
 *
 * When `bodies` is a map of body -> queried link indices, only those links and their
 * ancestor/carrier dependency closure are measured, swept, and enclosed.
 */
export function boundApartLinks(
  motion: IAutoMovieStagedMotion,
  bodies: readonly number[] | ReadonlyMap<number, ReadonlySet<number>>,
  interval: IAutoMovieMotionInterval,
  measuredCache?: Map<
    IAutoMovieResolvedRig,
    Map<
      number,
      {
        readonly sizes: readonly ISolidSize[];
        readonly ground: IAutoMovieRigSolidGround | null;
      }
    >
  >,
): (a: number, linkA: number, b: number, linkB: number) => number {
  const isMap: boolean = !Array.isArray(bodies);
  const bodyIds: Int32Array = isMap
    ? Int32Array.from((bodies as ReadonlyMap<number, ReadonlySet<number>>).keys())
    : Int32Array.from(bodies as readonly number[]);
  const bounds = boundMotion(
    {
      motion,
      interval,
      bodies: bodyIds,
      links: true,
    },
    true,
    isMap
      ? (bodies as ReadonlyMap<number, ReadonlySet<number>>)
      : undefined,
    measuredCache,
  );
  const boxes: Map<number, Map<number, IAutoMovieStagedBound>> = new Map();
  for (let i: number = 0; i < bounds.value.length; ++i) {
    const bound: IAutoMovieStagedBound = bounds.value[i]!;
    let byLink = boxes.get(bound.body);
    if (byLink === undefined) {
      byLink = new Map();
      boxes.set(bound.body, byLink);
    }
    byLink.set(bound.link, bound);
  }
  return (a: number, linkA: number, b: number, linkB: number): number => {
    const one: IAutoMovieStagedBound | undefined = boxes.get(a)?.get(linkA);
    const other: IAutoMovieStagedBound | undefined = boxes.get(b)?.get(linkB);
    if (one === undefined || other === undefined) return 0;
    const gx: number = Math.max(
      0,
      one.least.x - other.most.x,
      other.least.x - one.most.x,
    );
    const gy: number = Math.max(
      0,
      one.least.y - other.most.y,
      other.least.y - one.most.y,
    );
    const gz: number = Math.max(
      0,
      one.least.z - other.most.z,
      other.least.z - one.most.z,
    );
    return Math.sqrt(gx * gx + gy * gy + gz * gz);
  };
}
