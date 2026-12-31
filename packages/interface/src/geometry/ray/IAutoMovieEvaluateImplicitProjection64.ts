import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";

/**
 * Data and callback contracts shared by the EvaluateImplicitProjection64
 * operations.
 */
export namespace IAutoMovieEvaluateImplicitProjection64 {
  /**
   * Move a point along one declared constant physical direction onto the nearest
   * crossing of an implicit level, ahead or behind.
   *
   * Seed and target first derivatives use the caller's same parameter domain;
   * optional second derivatives are propagated analytically for curve consumers.
   * With `maxCurvature` the search is proven: a thin wall between two reads is not
   * passed, and a level reported as missing has no crossing within the search
   * distance. Without it the bound is estimated from the field's own reads and
   * the result says so. A level that is missing or only touched throws with
   * sixteen intervals of ray samples; the seed is never returned as replacement
   * geometry. A touched level can hide two crossings that lie closer together
   * than the rounding or a thousand-millionth of the search distance.
   */
  export interface IProps {
    /**
     * Finite seed point in millimetres in the field's Cartesian frame; the
     * continuation moves only along direction from this seed.
     */
    point: AutoMovieVector3Tuple;
    /**
     * One or more finite seed partial derivatives in millimetres per caller
     * parameter unit; parameter order matches target.partials and the
     * second-derivative matrices.
     */
    partials: readonly AutoMovieVector3Tuple[];
    /**
     * Optional square matrix of seed second partials, one row and column per
     * parameter, in millimetres per product of parameter units. Supplying it
     * requires a matching target.seconds matrix.
     */
    seconds?: readonly (readonly AutoMovieVector3Tuple[])[];
    /**
     * Finite nonzero constant projection direction in the seed frame;
     * normalized internally, so its input magnitude does not set the
     * displacement scale.
     */
    direction: AutoMovieVector3Tuple;
    /**
     * Desired field level and its derivatives in the same parameter domain as the
     * seed jet.
     */
    target: IPropsTarget;
    /**
     * Read the immutable scalar field, gradient and Hessian at a millimetre
     * query point. Exceptions propagate; a failed search queries sixteen
     * additional ray intervals for diagnostics before throwing.
     */
    field: (point: AutoMovieVector3Tuple) => IFieldJet;
    /**
     * Finite positive absolute displacement bound along the normalized
     * direction, millimetres; trial offsets outside either signed bound are not
     * queried for acceptance.
     *
     * @exclusiveMinimum 0
     */
    maxDistanceMm: number;
    /**
     * Greatest magnitude of the field's second derivative along the direction
     * anywhere within the search distance, field units per squared millimetre: a
     * number at least as large as the true one. It proves the first crossing.
     * Omit it when none is known.
     *
     * @minimum 0
     */
    maxCurvature?: number;
  }

  /** The target object of {@link IProps}. */
  export interface IPropsTarget {
    /**
     * Finite target scalar field level, in the field's caller-defined scalar
     * unit; not a physical distance unless the field itself has that unit.
     */
    value: number;
    /**
     * Finite target-level derivatives per caller parameter unit, with length
     * exactly equal to partials.length.
     */
    partials: readonly number[];
    /**
     * Finite square target-level second-derivative matrix when seed seconds are
     * supplied; otherwise second-order propagation is omitted.
     */
    seconds?: readonly (readonly number[])[];
  }

  /**
   * Move a point along one declared constant physical direction onto the nearest
   * crossing of an implicit level, ahead or behind.
   *
   * Seed and target first derivatives use the caller's same parameter domain;
   * optional second derivatives are propagated analytically for curve consumers.
   * With `maxCurvature` the search is proven: a thin wall between two reads is not
   * passed, and a level reported as missing has no crossing within the search
   * distance. Without it the bound is estimated from the field's own reads and
   * the result says so. A level that is missing or only touched throws with
   * sixteen intervals of ray samples; the seed is never returned as replacement
   * geometry. A touched level can hide two crossings that lie closer together
   * than the rounding or a thousand-millionth of the search distance.
   */
  export interface IResult {
    /**
     * Final accepted millimetre point on the declared ray; failure throws
     * rather than returning the seed as replacement geometry.
     */
    point: AutoMovieVector3Tuple;
    /**
     * Analytically propagated first partials in millimetres per original
     * parameter unit, in input parameter order.
     */
    partials: AutoMovieVector3Tuple[];
    /**
     * Propagated square matrix of second partials in millimetres per product of
     * parameter units; empty when input.seconds was omitted.
     */
    seconds: AutoMovieVector3Tuple[][];
    /**
     * Signed physical displacement from the seed along the normalized input
     * direction, millimetres, within the declared search bound.
     */
    offsetMm: number;
    /**
     * Signed final field.value minus target.value in field units: the rounding
     * left where neighbouring points of the ray are no longer told apart.
     */
    residual: number;
    /**
     * Final gradient dot normalized direction, field units per millimetre, never
     * zero.
     */
    directionalDerivative: number;
    /**
     * Whether the crossing is proven the nearest, by the stated bound on the
     * second derivative.
     */
    proven: boolean;
  }

  /** Scalar field value and Cartesian derivatives at one physical point. */
  export interface IFieldJet {
    /**
     * Scalar field value at the supplied point, in the same unit as
     * target.value.
     *
     * The search allows for an error of 64 machine epsilons of this value or of
     * the target level, whichever is larger. A field with a larger error can
     * hide a crossing even where `maxCurvature` is stated.
     */
    value: number;
    /**
     * Cartesian first derivatives of the scalar field, field units per
     * millimetre, in the seed frame.
     *
     * The returned partials are only as exact as this gradient. The proof of the
     * nearest crossing takes from it only how far the rounding of a point's
     * coordinates moves the value. It holds while the true gradient there is at
     * most four times as long as this one.
     */
    gradient: AutoMovieVector3Tuple;
    /**
     * Three Cartesian Hessian rows, field units per squared millimetre, used
     * directly for requested second-order chain rules; the caller owns
     * dimension and derivative correctness.
     */
    hessian: readonly AutoMovieVector3Tuple[];
  }
}
