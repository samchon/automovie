import type {
  IAutoMovieModelProducts, IAutoMoviePhysicalShapeBox, IAutoMovieTransform,
} from "@automovie/interface";

import type { IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { ISweepRoot } from "./ISweepRoot";
import { boxIntervals } from "./boxIntervals";
import { prepareBoxProjections } from "./prepareBoxProjections";
import { turnPhase } from "./turnPhase";

export function prepareBoxSweep(
  frame: IAutoMovieTransform, axis: Pick<IAutoMovieModelProducts.IAxis, "direction" | "unit">,
  start: number, end: number,
): (moving: Parameters<typeof prepareBoxProjections>[0], fixed: IAutoMoviePhysicalShapeBox) => ISweepRoot | null {
  if (![start, end].every(Number.isFinite)) throw new RangeError("Unrepresentable sweep travel");
  if (axis.unit === "m") return (moving, fixed): ISweepRoot | null => {
    const project = prepareBoxProjections(moving, fixed, frame, axis.direction);
    return boxIntervals(project(0, start), project(0, end))[0]?.[0] ?? null;
  };
  const { x, y, z } = axis.direction;
  if (x || z || y !== 1) throw new RangeError("Expected a single local Y hinge");
  const sign: number = end > start ? 1 : -1;
  const from: number = sign * start;
  const to: number = sign * end;
  const first: number = Math.floor(from / 90);
  if (!Number.isSafeInteger(90 * first) || !Number.isSafeInteger(90 * (first + 5)) ||
    !(90 * first <= from && from < 90 * (first + 1)))
    throw new RangeError("Cannot isolate the starting quadrant");

  return (moving, fixed): ISweepRoot | null => {
    const project = prepareBoxProjections(moving, fixed, frame, axis.direction);
    type Rows = IMotionKeyFraction[][];
    const orientations: Map<number, Rows> = new Map();
    // A whole turn repeats exactly. Include the initial partial quadrant
    // again at its next occurrence so its omitted prefix is covered.
    for (let q: number = first; q <= first + 4 && q * 90 < to; ++q) {
      const spans = boxIntervals(at(q), at(q + 1), at(q + 2));
      for (const [a, b] of spans) {
        if (q === first && from !== q * 90) {
          const exit: ISweepRoot = turnPhase(b, q, from, to);
          if (exit.high < 0) continue;
          if (exit.low < 0) throw new RangeError("Unresolved contact at the initial angle");
        }
        const entry: ISweepRoot = turnPhase(a, q, from, to);
        if (entry.low > 1) return null;
        if (entry.high <= 0) return { low: 0, high: 0 };
        if (entry.low < 0 || entry.high > 1)
          throw new RangeError(`Unresolved contact in [${entry.low}, ${entry.high}]`);
        return entry;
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
