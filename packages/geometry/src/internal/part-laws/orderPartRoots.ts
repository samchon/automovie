import type { IAutoMovieModelUnknown } from "@automovie/interface";

import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

/** Compare published coordinates in units of each range, retaining exact ties. */
export function orderPartRoots(
  members: readonly Required<IAutoMovieModelUnknown>[],
  roots: readonly (readonly number[])[],
): readonly (readonly number[])[] {
  const axes = members.map(({ start, min, max }) => ({
    start: toMotionKeyFraction(start),
    width: subtractMotionKeyFractions(toMotionKeyFraction(max), toMotionKeyFraction(min)),
  }));
  const ranked = roots.map((root) => {
    let distance = MOTION_KEY_ZERO;
    for (const [i, { start, width }] of axes.entries()) {
      if (!width.numerator) continue;
      const offset = subtractMotionKeyFractions(toMotionKeyFraction(root[i]!), start);
      const d = divideMotionKeyFractions(offset, width);
      distance = addMotionKeyFractions(distance, multiplyMotionKeyFractions(d, d));
    }
    return { root, distance };
  });
  ranked.sort((a, b) => {
    const order = compareMotionKeyFractions(a.distance, b.distance);
    if (order) return order;
    for (let i = 0; i < members.length; i++)
      if (a.root[i] !== b.root[i]) return a.root[i]! - b.root[i]!;
    return 0;
  });
  return ranked.map(({ root }) => root);
}
