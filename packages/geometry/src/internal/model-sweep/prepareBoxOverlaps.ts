import type {
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieTransform,
} from "@automovie/interface";

import {
  MOTION_KEY_ZERO,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ISweepRoot } from "./ISweepRoot";
import { boxIntervals } from "./boxIntervals";
import { compareSweepRoots } from "./compareSweepRoots";
import { prepareBoxProjections } from "./prepareBoxProjections";
import { turnPhase } from "./turnPhase";

const ZERO_ROOT: ISweepRoot = { low: 0, high: 0, exact: MOTION_KEY_ZERO };

/**
 * Enumerate lower boundaries of closed projection intervals in coordinate order.
 *
 * Coordinates are fractions of the supplied slide or turn. A turn visits at
 * most five quadrants, including the starting quadrant again after a full
 * revolution. Adjacent quadrants may share an endpoint. The limit permits
 * pruning whole later quadrants.
 */
export function prepareBoxOverlaps(
  frame: IAutoMovieTransform, axis: Pick<IAutoMovieModelProducts.IAxis, "direction" | "unit">,
  start: number, end: number,
): (
  moving: Parameters<typeof prepareBoxProjections>[0],
  fixed: IAutoMoviePhysicalShapeBox,
  limit?: ISweepRoot | null,
) => Generator<ISweepRoot, null> {
  if (axis.unit === "m") return function* (moving, fixed, limit): Generator<ISweepRoot, null> {
    const project = prepareBoxProjections(moving, fixed, frame, axis.direction);
    for (const [lower] of boxIntervals(project(0, start), project(0, end), undefined, limit ?? undefined))
      yield lower;
    return null;
  };
  const { x, y, z } = axis.direction;
  if (x || z || y !== 1)
    throw new RangeError("Expected a single local Y hinge");
  const sign: number = end > start ? 1 : -1;
  const from: number = sign * start;
  const to: number = sign * end;
  const first: number = Math.floor(from / 90);
  if (!Number.isSafeInteger(90 * first) || !Number.isSafeInteger(90 * (first + 5)) ||
    90 * first > from || from >= 90 * (first + 1))
    throw new RangeError("Cannot isolate the starting quadrant");

  return function* (moving, fixed, limit): Generator<ISweepRoot, null> {
    const project = prepareBoxProjections(moving, fixed, frame, axis.direction);
    type Rows = IMotionKeyFraction[][];
    const orientations: Map<number, Rows> = new Map();
    // A whole turn repeats exactly. Include the initial partial quadrant
    // again at its next occurrence so its omitted prefix is covered.
    for (let q: number = first; q <= first + 4 && q * 90 < to; ++q) {
      if (q > first && limit !== undefined && limit !== null) {
        const qStart: ISweepRoot = turnPhase(ZERO_ROOT, q, from, to);
        if (compareSweepRoots(qStart, limit) > 0) return null;
      }
      const spans = boxIntervals(at(q), at(q + 1), at(q + 2));
      for (const [a, b] of spans) {
        if (q === first && from !== q * 90) {
          const exit: ISweepRoot = turnPhase(b, q, from, to);
          if (exit.high < 0) continue;
          if (exit.low < 0)
            throw new RangeError("Unresolved contact at the initial angle");
        }
        const entry: ISweepRoot = turnPhase(a, q, from, to);
        if (entry.low > 1) return null;
        if (entry.high <= 0) {
          yield { low: 0, high: 0 };
          continue;
        }
        if (entry.low < 0 || entry.high > 1)
          throw new RangeError(`Unresolved contact in [${entry.low}, ${entry.high}]`);
        yield entry;
      }
    }
    return null;

    function at(q: number): Rows {
      const index: number = (q % 4 + 4) % 4;
      let value: Rows | undefined = orientations.get(index);
      if (!value) {
        value = project(sign * index, 0);
        orientations.set(index, value);
      }
      return value;
    }
  };
}
