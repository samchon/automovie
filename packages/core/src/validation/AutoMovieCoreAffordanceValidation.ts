import { AutoMovieGeometryAffordanceAdmissionOperations } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceTravelRange,
  IAutoMovieViolationAppendRotationSink,
} from "@automovie/interface";

const affordanceLeadingTravelImplementation = SharedModelValidation.affordanceLeadingTravel;

import { prepareAffordanceFollowedTravel as prepareAffordanceFollowedTravelImplementation } from "../internal/affordance-admission/prepareAffordanceFollowedTravel";

import { AutoMovieGeometryModelValidationOperations as SharedModelValidation } from "@automovie/geometry";
const validateAffordanceImplementation = SharedModelValidation.validateAffordance;

const affordanceFollowedTravelImplementation = AutoMovieGeometryAffordanceAdmissionOperations.affordanceFollowedTravel;
const affordanceTravelRangeImplementation = AutoMovieGeometryAffordanceAdmissionOperations.affordanceTravelRange;
const prepareAffordanceLeadingTravelImplementation = AutoMovieGeometryAffordanceAdmissionOperations.prepareAffordanceLeadingTravel;

/** Validate affordances and measure their coupled travel. */
export namespace AutoMovieCoreAffordanceValidation {
  /**
   * Admit a frame, require every optional dimension present to be positive,
   * admit a surface's drawable outline, then require stack-top extent plan
   * points to span area or point-like kinds to have null extent.
   *
   * An `outline` belongs to a `surface` with a `width` and `depth`; it has at
   * least three finite XZ points, each inside the width by depth rectangle
   * centred on the frame within a nanometre, encloses positive area and is
   * simple, no two of its non-adjacent edges meeting, because the render clips
   * the surface's graphics to it.
   */
  export function validateAffordance(
    affordance: IAutoMovieAffordance,
    path: string,
    collector: IAutoMovieViolationAppendRotationSink,
  ): void {
    validateAffordanceImplementation(affordance, path, collector);
  }

  /**
   * A follower's travel at its leader's travel, by the rule its `follows`
   * declares: the leader's travel times `ratio`, or the piecewise-linear
   * interpolation of `table`.
   *
   * A leader's travel outside the table's first and last inputs takes the
   * nearer end's output; engine admission requires a table to cover the
   * leader's whole range, so an admitted model never reaches that case.
   * Interior reads reorder the arithmetic when an intermediate width or product
   * loses range.
   *
   * @param follows The follower's rule.
   * @param leader The leader's travel, in its kind's unit.
   * @returns The follower's travel, in its kind's unit.
   */
  export function affordanceFollowedTravel(
    follows: IAutoMovieAffordanceCoupling,
    leader: number,
  ): number {
    return affordanceFollowedTravelImplementation(follows, leader);
  }

  /** Prepare the fixed segments of a forward articulation coupling. */
  export function prepareAffordanceFollowedTravel(
    follows: IAutoMovieAffordanceCoupling,
  ): (leader: number) => number {
    return prepareAffordanceFollowedTravelImplementation(follows);
  }

  /**
   * The unique leader travel that gives a requested follower travel.
   *
   * @param follows The coupling, in each articulation's travel unit.
   * @param follower The requested follower travel.
   * @param domain The leader's legal range, when known. Its forward images
   *   admit and recover the exact endpoints before inverse arithmetic can round
   *   outside them.
   * @returns The leader travel, or null for a zero ratio, a malformed or
   *   non-monotone table, an inverse that overflows binary64, or a request
   *   outside the table's image. This does not grant permission to drive a
   *   follower; `reversible` grants that at the state boundary.
   */
  export function affordanceLeadingTravel(
    follows: IAutoMovieAffordanceCoupling,
    follower: number,
    domain?: IAutoMovieAffordanceTravelRange.IResult,
  ): number | null {
    return affordanceLeadingTravelImplementation(follows, follower, domain);
  }

  /** Prepare a coupling's inverse and the forward images of its legal bounds. */
  export function prepareAffordanceLeadingTravel(
    follows: IAutoMovieAffordanceCoupling,
    domain?: IAutoMovieAffordanceTravelRange.IResult,
  ): (follower: number) => number | null {
    return prepareAffordanceLeadingTravelImplementation(follows, domain);
  }

  /**
   * The travel range of an articulation affordance, in its kind's unit: degrees
   * for a `hinge`, `knob`, `crank` and `wheel`, metres for a `slider`,
   * `button`, `pedal` and `trigger`.
   *
   * A `wheel` turns `travel` to either side, a `crank` without `travel` has no
   * limit, a `hinge`, `knob` or `slider` runs from minus its `reverse` to
   * `travel`, and every other kind runs from 0 to `travel`, as
   * `IAutoMovieAffordance.travel` and `reverse` state; without `reverse` the
   * least travel is 0, the one-way articulation. An articulation without
   * `travel` other than a crank does not move forward, so its greatest travel
   * is 0. The kind is not checked: the caller passes an articulation.
   *
   * @param affordance The articulation.
   * @returns The least and greatest travel; null for an end without a limit.
   */
  export function affordanceTravelRange(
    affordance: IAutoMovieAffordance,
  ): IAutoMovieAffordanceTravelRange.IResult {
    return affordanceTravelRangeImplementation(affordance);
  }
}
