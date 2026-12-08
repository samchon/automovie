import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICircle } from "./ICircle";
import { ROUNDING } from "./ROUNDING";
import { SIDED as HINGED_CHAIN_SIDE_SIDED } from "./SIDED";
import { cosine } from "./cosine";
import { prepareRead } from "./prepareRead";

/*
 * The bend hint's side term of a hinged chain's swivel, read in closed form.
 *
 * The mid joint's offset across the root-to-target axis at swivel `s` degrees
 * is its offset at 0 turned by `s` about that axis, so its unit direction is
 * `cos s e0 + sin s e90` and its dot with the side is `R cos(s - p)`, with `R`
 * and `p` read from the offsets at 0 and 90 degrees. The term `(1 - dot) min(1,
 * off / SIDED)` is therefore least at `p`, the swivel that puts the mid joint
 * toward the hint: the pole of two-bone IK. `bound` gives the term's least
 * value over an interval and `peak` gives `p`.
 */

/**
 * A lower bound of twice the hint-side term over a swivel interval: at the
 * peak when the interval holds it, else at the nearer end.
 * Parameter side: The unit hint direction across the axis.
 * Returns: A reader, by the mid joint's offset across the axis at a swivel,
 * degrees, of the bound over `low` to `high` degrees; zero for a limb straight
 * to within rounding.
 */
export function prepareBound(
  side: IAutoMovieVector3,
): (
  offset: (swivel: number) => IAutoMovieVector3,
) => (low: number, high: number) => number {
  const read: (
    offset: (swivel: number) => IAutoMovieVector3,
  ) => ICircle | null = prepareRead(side);
  return (
    offset: (swivel: number) => IAutoMovieVector3,
  ): ((low: number, high: number) => number) => {
    const circle: ICircle | null = read(offset);
    if (circle === null) return (): number => 0;
    const { off, reach, phase }: ICircle = circle;
    const weight: number = 2 * Math.min(1, off / HINGED_CHAIN_SIDE_SIDED);
    return (low: number, high: number): number => {
      const next: number = phase + 360 * Math.ceil((low - phase) / 360);
      const top: number =
        high - low >= 360 || next <= high
          ? reach
          : reach * Math.max(cosine(low - phase), cosine(high - phase));
      return Math.max(0, weight * (1 - top) - ROUNDING);
    };
  };
}
