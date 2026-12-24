import type {
  IAutoMovieBoxExcludedSwivels,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import type { IChart } from "./IChart";
import type { IReading } from "./IReading";
import type { IRefused } from "./IRefused";
import { prepareChart } from "./prepareChart";

type ISwivelReadingCone = AutoMovieGeometryKinematicsOperations.ISwivelReadingCone;
const prepareSwivelJointReading = AutoMovieGeometryKinematicsOperations.prepareSwivelJointReading;
const prepareSwivelReadingCone = AutoMovieGeometryKinematicsOperations.prepareSwivelReadingCone;

/**
 * Prepare the arcs of swivels a joint's three-angle box provably refuses in each of the
 * two charts `decomposeJointRotationOnBasis` chooses between, for a joint whose
 * bone-local rotation is a fixed rotation turned about a fixed axis by the
 * swivel (the chain root of `hingedArmSwivel.pose`), as `boxExcludedSwivels`
 * states them: each clinical bound is a sinusoid of the swivel
 * (`AutoMovieGeometrySwivelJointReadings.prepareBounds`; Tolani, Goswami and Badler 2000, section
 * 3.2.3), refused on the arc where it exceeds `MARGIN` (`AutoMovieGeometrySwivelArcs.above`), an
 * abduction ceiling that rises with flexion at its highest
 * (`AutoMovieGeometrySwivelJointReadings.interval`). A swing cone (`swingDeg`) couples flexion
 * and abduction, so its boundary is no sinusoid's root: it is refused on each
 * one-degree piece of the turn where its closed-form bound over the piece
 * certainly exceeds it (`AutoMovieGeometrySwivelJointReadings.prepareConeExceeded`), the only limit
 * read piece by piece. The pieces are found by halving the turn: an interval
 * the cone certainly exceeds is refused whole and one it certainly stays within
 * (`AutoMovieGeometrySwivelJointReadings.prepareConeWithin`) holds none, so only the pieces near the
 * cone's boundary are read one by one.
 * Parameter props: The joint; `joint` is not read.
 * Returns: A reader of each chart's merged refused arcs, degrees, the principal
 * chart first, from the joint's rotation by swivel; every swivel where they
 * cover a turn; none for an unconstrained joint or one gated by swing and
 * twist, whose box no chart reads.
 */
export function prepareBoxRefusedArcs(
  props: Omit<IAutoMovieBoxExcludedSwivels.IProps, "rotation">,
): (
  rotation: IAutoMovieBoxExcludedSwivels.IProps["rotation"],
) => [IRefused, IRefused] {
  const constraint: IAutoMovieJointConstraint | null = props.constraint;
  if (
    constraint === null ||
    (constraint.swingTwist !== undefined && constraint.swingTwist !== null)
  )
    return (): [IRefused, IRefused] => [[], []];
  const read: (
    rotation: IAutoMovieBoxExcludedSwivels.IProps["rotation"],
  ) => IReading = prepareSwivelJointReading(props.basis);
  const coneOf: (
    reading: IReading,
  ) => ISwivelReadingCone | null =
    prepareSwivelReadingCone(constraint, props.frame);
  const principal: IChart = prepareChart(constraint, props.frame, false);
  const alternate: IChart = prepareChart(constraint, props.frame, true);
  return (
    rotation: IAutoMovieBoxExcludedSwivels.IProps["rotation"],
  ): [IRefused, IRefused] => {
    const reading: IReading = read(rotation);
    const cone: ISwivelReadingCone | null =
      coneOf(reading);
    return [principal(reading, cone), alternate(reading, cone)];
  };
}
