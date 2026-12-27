import {
  type IMotionKeyFraction,
  addMotionKeyFractions,
  roundMotionKeyFraction,
  toMotionKeyFraction,
} from "./motionKeyFraction";
import type { IGridRoot } from "./solveUnitPolynomialRoots/IGridRoot";

/** Enclose a local root or knot on the absolute clock, including both rounding errors. */
export function projectCubicRoot<T extends Pick<IGridRoot, "start" | "end">>(
  root: T,
  epoch: number,
): Omit<T, "start" | "end"> & Pick<IGridRoot, "start" | "end"> {
  if (epoch === 0) return root;
  const origin: IMotionKeyFraction = toMotionKeyFraction(epoch);
  const low: IMotionKeyFraction = addMotionKeyFractions(origin, toMotionKeyFraction(root.start));
  const high: IMotionKeyFraction = root.start === root.end
    ? low
    : addMotionKeyFractions(origin, toMotionKeyFraction(root.end));
  return {
    ...root,
    start: roundMotionKeyFraction(low, -1),
    end: roundMotionKeyFraction(high, 1),
  };
}
