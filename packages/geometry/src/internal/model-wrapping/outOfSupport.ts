import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, scale } from "../vectors/vector3";

/**
 * The direction out of the parts for each bar. A bar that hangs free between two others
 * turns evenly from the one to the other, and before the first and after the last that lie on a part it
 * keeps theirs.
 */
export function outOfSupport(
  touches: readonly (IAutoMovieVector3 | null)[], otherwise: IAutoMovieVector3,
): IAutoMovieVector3[] {
  let before: number = -1;
  const known: number[] = touches.map((touch, i) => {
    if (touch) before = i;
    return before;
  });
  let after: number = -1;
  const out: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(touches.length);
  for (let i: number = touches.length - 1; i >= 0; --i) {
    if (touches[i]) after = i;
    const a: IAutoMovieVector3 | null = known[i]! < 0
      ? null
      : touches[known[i]!]!;
    const b: IAutoMovieVector3 | null = after < 0 ? null : touches[after]!;
    if (!a || !b) out[i] = a ?? b ?? otherwise;
    else {
      const share: number = after === known[i]
        ? 0
        : (i - known[i]!) / (after - known[i]!);
      out[i] = addScaled(scale(a, 1 - share), b, share);
    }
  }
  return out;
}
