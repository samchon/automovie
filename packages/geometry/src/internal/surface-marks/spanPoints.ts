import type { ISpan } from "./ISpan";

/** The box around points of three numbers each. */
export function spanPoints(positions: ArrayLike<number>): ISpan {
  const least: number[] = [Infinity, Infinity, Infinity];
  const most: number[] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < positions.length; ++i) {
    least[i % 3] = Math.min(least[i % 3]!, positions[i]!);
    most[i % 3] = Math.max(most[i % 3]!, positions[i]!);
  }
  return { least, most };
}
