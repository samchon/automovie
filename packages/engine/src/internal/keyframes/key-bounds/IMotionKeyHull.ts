import type { IMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type {
  AutoMovieEngineMotionKeyCurve as Curve,
} from "../../../motion/AutoMovieEngineMotionKeyCurve";

export interface IMotionKeyHull {
  readonly range: Curve.IRange;
  readonly controls: readonly IMotionKeyFraction[];
}
