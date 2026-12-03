import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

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
export namespace hingedChainSide {
  /*
   * The mid joint's distance from the line to the target, metres, from which
   * the bend hint's side weighs in full (provisional: a millimetre, past any
   * rounding of a limb's joints and short of any bend one sees).
   */
  export const SIDED: number = 1e-3;

  /*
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
      const weight: number = 2 * Math.min(1, off / SIDED);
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

  /*
   * The swivel at which the hint-side term is least, the pole of two-bone IK.
   * Parameter side: The unit hint direction across the axis.
   * Returns: A reader, by the mid joint's offset across the axis at a swivel,
   * degrees, of the phase `p`, degrees in [0, 360); null for a limb straight to
   * within rounding.
   */
  export function preparePeak(
    side: IAutoMovieVector3,
  ): (offset: (swivel: number) => IAutoMovieVector3) => number | null {
    const read: (
      offset: (swivel: number) => IAutoMovieVector3,
    ) => ICircle | null = prepareRead(side);
    return (offset: (swivel: number) => IAutoMovieVector3): number | null => {
      const circle: ICircle | null = read(offset);
      return circle === null ? null : ((circle.phase % 360) + 360) % 360;
    };
  }
}

/*
 * The cosine of an angle in degrees.
 */
function cosine(degrees: number): number {
  return Math.cos((degrees * Math.PI) / 180);
}

/*
 * Below this a bound is lowered, deviation units: a hundred times the float
 * error of reading the same side term two ways (a few operations at 2^-53
 * relative on a term of at most 4), so the bound stays below every candidate it
 * bounds.
 */
const ROUNDING: number = 1e-12;

/*
 * The mid joint's side circle: offset length at 0 degrees, metres; the side
 * dot's amplitude; its phase, degrees.
 */
interface ICircle {
  /*
   * The mid joint's offset across the axis at swivel 0, metres.
   */
  off: number;

  /*
   * The amplitude of the side dot over the swivel.
   */
  reach: number;

  /*
   * The swivel at which the side dot is greatest, degrees.
   */
  phase: number;
}

/*
 * A reader of the circle from the offsets at 0 and 90 degrees; null for a limb
 * straight to within rounding.
 */
function prepareRead(
  side: IAutoMovieVector3,
): (offset: (swivel: number) => IAutoMovieVector3) => ICircle | null {
  return (offset: (swivel: number) => IAutoMovieVector3): ICircle | null => {
    const zero: IAutoMovieVector3 = offset(0);
    const quarter: IAutoMovieVector3 = offset(90);
    const off: number = AutoMovieEngineVector3.length(zero);
    const across: number = AutoMovieEngineVector3.length(quarter);
    if (off < 1e-9 || across < 1e-9) return null;
    const a: number = AutoMovieEngineVector3.dot(zero, side) / off;
    const b: number = AutoMovieEngineVector3.dot(quarter, side) / across;
    return {
      off,
      reach: Math.hypot(a, b),
      phase: (Math.atan2(b, a) * 180) / Math.PI,
    };
  };
}
