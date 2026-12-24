import type { IQuadrupedProportionsDock } from "./IQuadrupedProportionsDock";
import type { IQuadrupedProportionsRay } from "./IQuadrupedProportionsRay";
import type { QuadrupedProportion } from "./QuadrupedProportion";

/**
 * The tail, fractions of the height at the withers: its bar's radius, its root
 * and its line, stated by its tip below and behind the root or by a length and
 * a pitch.
 */
export type IQuadrupedProportionsTail = {
  /** The tail bar's radius. */
  radius: QuadrupedProportion;

  /**
   * The root: beside the hip joints, or equally far up and back from the centre
   * of the hindquarters' rounded end, a fraction of the barrel's half-depth.
   */
  dock: number | Readonly<IQuadrupedProportionsDock>;
} & (
  | {
      /** The tip below the root. */
      drop: number;

      /** The tip behind the root. */
      back: number;
    }
  | IQuadrupedProportionsRay
);
