import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmCurveSpec,
} from "@automovie/interface";

import { HUMAN_ARM_CURVE_SPEC_IDENTITY } from "../../../internal/arm/arm-curve-spec/HUMAN_ARM_CURVE_SPEC_IDENTITY";
import { humanArmCurveSpecApply } from "../../../internal/arm/arm-curve-spec/humanArmCurveSpecApply";
import { humanArmCurveSpecBezierPoint } from "../../../internal/arm/arm-curve-spec/humanArmCurveSpecBezierPoint";
import { humanArmCurveSpecBezierSpans } from "../../../internal/arm/arm-curve-spec/humanArmCurveSpecBezierSpans";
import { humanArmCurveSpecCompose } from "../../../internal/arm/arm-curve-spec/humanArmCurveSpecCompose";
import { humanArmCurveSpecQuinticControls } from "../../../internal/arm/arm-curve-spec/humanArmCurveSpecQuinticControls";
import { humanArmCurveSpecQuinticPoint } from "../../../internal/arm/arm-curve-spec/humanArmCurveSpecQuinticPoint";
import { humanSegmentFrameInverse } from "../../../internal/kinematics/segment-frame/humanSegmentFrameInverse";
import { humanSegmentFrameToWorldDirection } from "../../../internal/kinematics/segment-frame/humanSegmentFrameToWorldDirection";
import { humanSegmentFrameUnit } from "../../../internal/kinematics/segment-frame/humanSegmentFrameUnit";

/**
 * Typed curve specification for the arm experiment: every original arm curve
 * names its own local frame, its datums with their sources, its constraints,
 * its representation and handle rule, and its consumers. Frames are rigid
 * transforms relative to their parent, so a world placement exists only by
 * composing parents. Units are the public input's calibration millimetres.
 */
export namespace AutoMovieHumanArmCurveSpec {
  /** Apply a transform to a child point. */
  export function apply(
    t: IAutoMovieHumanArmCurveSpec.ITransform,
    p: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanArmCurveSpecApply(t, p);
  }

  /** Apply only the rotation to a child direction. */
  export function rotate(
    t: IAutoMovieHumanArmCurveSpec.ITransform,
    d: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanSegmentFrameToWorldDirection(t, d);
  }

  /** Compose `parent ∘ child`: the child frame in the parent's parent. */
  export function compose(
    parent: IAutoMovieHumanArmCurveSpec.ITransform,
    child: IAutoMovieHumanArmCurveSpec.ITransform,
  ): IAutoMovieHumanArmCurveSpec.ITransform {
    return humanArmCurveSpecCompose(parent, child);
  }

  /** Inverse rigid transform. */
  export function inverse(
    t: IAutoMovieHumanArmCurveSpec.ITransform,
  ): IAutoMovieHumanArmCurveSpec.ITransform {
    return humanSegmentFrameInverse(t);
  }

  /** Identity transform. */
  export const IDENTITY = HUMAN_ARM_CURVE_SPEC_IDENTITY;

  /** Dot product. */
  export function dot(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return AutoMovieGeometrySolidVector.dot(a, b);
  }

  /** Cross product. */
  export function cross(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.cross(a, b);
  }

  /**
   * Point of a cubic Bézier chain at chain parameter `u = i + t` by de
   * Casteljau's algorithm; `u` is clamped to the chain's span range.
   */
  export function bezierPoint(
    chain: IAutoMovieHumanArmCurveSpec.IBezierChain,
    u: number,
  ): AutoMovieVector3Tuple {
    return humanArmCurveSpecBezierPoint(chain, u);
  }

  /**
   * Number of cubic spans in a chain; throws on a layout that is not 3n + 1
   * (open) or 3n (closed).
   */
  export function bezierSpans(
    chain: IAutoMovieHumanArmCurveSpec.IBezierChain,
  ): number {
    return humanArmCurveSpecBezierSpans(chain);
  }

  /**
   * The six Bézier control points of the quintic Hermite span `a`..`b` in the
   * same parameter, exactly (human/curves.md "Preserve The Actual Parameter"):
   * with `h = b.q - a.q`, P1 = A + h A1 / 5, P2 = A + 2 h A1 / 5
   *
   * - H^2 A2 / 20, P3 = B - 2 h B1 / 5 + h^2 B2 / 20, P4 = B - h B1 / 5.
   */
  export function quinticControls(
    a: IAutoMovieHumanArmCurveSpec.IHermiteKnot,
    b: IAutoMovieHumanArmCurveSpec.IHermiteKnot,
  ): AutoMovieVector3Tuple[] {
    return humanArmCurveSpecQuinticControls(a, b);
  }

  /**
   * Point of a quintic Hermite chain at parameter `q` (clamped to the knot
   * range), from its Bézier form.
   */
  export function quinticPoint(
    curve: IAutoMovieHumanArmCurveSpec.IQuinticHermite,
    q: number,
  ): AutoMovieVector3Tuple {
    return humanArmCurveSpecQuinticPoint(curve, q);
  }

  /** Unit vector; throws on a zero vector instead of substituting one. */
  export function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return humanSegmentFrameUnit(a);
  }
}
