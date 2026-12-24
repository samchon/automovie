import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
} from "@automovie/interface";

import { AutoMovieGeometrySwivelJointReadings } from "../../kinematics/inverse/AutoMovieGeometrySwivelJointReadings";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySwivelArcsOperations } from "../../operations/AutoMovieGeometrySwivelArcsOperations";
import type { ISwivelJoint } from "./ISwivelJoint";
import type { ISwivelRange } from "./ISwivelRange";
import type { ISwivelReading } from "./ISwivelReading";
import { swivelViolated } from "./swivelViolated";

type ISwivelReadingCone = AutoMovieGeometryKinematicsOperations.ISwivelReadingCone;
const SWIVEL_READING_AXES = AutoMovieGeometrySwivelJointReadings.AXES;
type SwivelReadingAxis = AutoMovieGeometryKinematicsOperations.SwivelReadingAxis;
const prepareSwivelJointReading = AutoMovieGeometryKinematicsOperations.prepareSwivelJointReading;
const prepareSwivelReadingBounds = AutoMovieGeometryKinematicsOperations.prepareSwivelReadingBounds;
const prepareSwivelReadingCone = AutoMovieGeometryKinematicsOperations.prepareSwivelReadingCone;
const swivelReadingInterval = AutoMovieGeometryKinematicsOperations.swivelReadingInterval;
const swivelReadingRig = AutoMovieGeometryKinematicsOperations.swivelReadingRig;
const leastSinusoidSwivel = AutoMovieGeometrySwivelArcsOperations.leastSinusoidSwivel;
const scaledSinusoid = AutoMovieGeometrySwivelArcsOperations.scaledSinusoid;

export function prepareBoxLeastSwivels(
  props: ISwivelJoint,
): (rotation: (swivel: number) => IAutoMovieQuaternion) => number[] | null {
  const constraint: IAutoMovieJointConstraint | null = props.constraint;
  if (
    constraint === null ||
    (constraint.swingTwist !== undefined && constraint.swingTwist !== null)
  )
    return (): null => null;

  // Each axis's interval, in both charts' order.
  const ranges: readonly ISwivelRange[] =
    SWIVEL_READING_AXES.flatMap(
      (axis: SwivelReadingAxis): ISwivelRange[] => {
        const range: IAutoMovieAngleRange | null =
          swivelReadingInterval(constraint, axis);
        return range === null
          ? []
          : [
              {
                axis,
                rig: swivelReadingRig(
                  range,
                  props.frame?.[axis],
                ),
              },
            ];
      },
    );
  const readOf: (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ) => ISwivelReading = prepareSwivelJointReading(props.basis);
  const coneOf: (
    reading: ISwivelReading,
  ) => ISwivelReadingCone | null =
    prepareSwivelReadingCone(constraint, props.frame);
  const bounders: readonly {
    axis: SwivelReadingAxis;
    bounds: (
      source: ISwivelReading[SwivelReadingAxis],
    ) => IAutoMovieSwivelArcs.ISinusoid[];
  }[] = [false, true].flatMap((alternate: boolean) =>
    ranges.map(({ axis, rig }: ISwivelRange) => ({
      axis,
      bounds: prepareSwivelReadingBounds(rig, alternate),
    })),
  );
  return (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ): number[] | null => {
    const reading: ISwivelReading = readOf(rotation);
    const swivels: number[] = [];
  // The cone is least where the twist axis turns least from rest, the
  // greatest `cos f cos a`, the outer angle's vector `x`.
    const cone: ISwivelReadingCone | null =
    coneOf(reading);
    if (cone !== null) {
      const least: number | null = leastSinusoidSwivel(
        scaledSinusoid(cone.outer, -1),
      );
      if (least !== null) swivels.push(least);
    }
    for (const { axis, bounds } of bounders)
    for (const bound of bounds(reading[axis])) {
      if (!swivelViolated(bound)) continue;
      const least: number | null = leastSinusoidSwivel(bound);
      if (least !== null) swivels.push(least);
    }
    return swivels;
  };
}
