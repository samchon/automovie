import type {
  AutoMovieEngineMotionKeyCurve as Curve,
} from "../../../motion/AutoMovieEngineMotionKeyCurve";
import type { IMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";

/** One axis's value range over a key span and the controls bounding it. */
export interface IMotionKeyHull {
  readonly range: Curve.IRange;
  readonly controls: readonly IMotionKeyFraction[];
}
