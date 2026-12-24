import type {
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometrySwivelJointReadings } from "../../kinematics/inverse/AutoMovieGeometrySwivelJointReadings";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySwivelArcsOperations } from "../../operations/AutoMovieGeometrySwivelArcsOperations";
import type { IImmobileAxisSwivelsProps } from "./IImmobileAxisSwivelsProps";

type ISwivelJointRead = AutoMovieGeometryKinematicsOperations.ISwivelJointRead;
const SWIVEL_READING_AXES = AutoMovieGeometrySwivelJointReadings.AXES;
type SwivelReadingAxis = AutoMovieGeometryKinematicsOperations.SwivelReadingAxis;
const prepareSwivelJointReading = AutoMovieGeometryKinematicsOperations.prepareSwivelJointReading;
const swivelReadingRig = AutoMovieGeometryKinematicsOperations.swivelReadingRig;
const DEG2RAD = AutoMovieGeometryQuaternion.DEG2RAD;
const combinedSinusoids = AutoMovieGeometrySwivelArcsOperations.combinedSinusoids;
const sinusoidRoots = AutoMovieGeometrySwivelArcsOperations.sinusoidRoots;

export function prepareImmobileAxisSwivels(
  props: IImmobileAxisSwivelsProps,
): (rotation: (swivel: number) => IAutoMovieQuaternion) => number[] | null {
  const constraint: IAutoMovieJointConstraint | null = props.constraint;
  if (constraint === null) return (): null => null;
  if (constraint.swingTwist !== undefined && constraint.swingTwist !== null)
    return (): null => null;
  const immobile: SwivelReadingAxis[] =
    SWIVEL_READING_AXES.filter(
      (axis: SwivelReadingAxis): boolean =>
        constraint[axis] === null,
    );
  if (immobile.length !== 1) return (): null => null;
  const axis: SwivelReadingAxis = immobile[0]!;

  // The axis's clinical zero as the rest-relative angle the entries read.
  const neutral: number =
    swivelReadingRig(
      { min: 0, max: 0 },
      props.frame?.[axis],
    )[0] * DEG2RAD;
  const sine: number = Math.sin(neutral);
  const readOf: ReturnType<typeof prepareSwivelJointReading> =
    prepareSwivelJointReading(props.basis);
  return (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ): number[] | null => {
    const read: ISwivelJointRead =
      readOf(rotation)[axis];
    return sinusoidRoots(
      read.type === "middle"
        ? { ...read.sine, a: read.sine.a - sine }
        : combinedSinusoids(
            read.y,
            Math.cos(neutral * read.turn),
            read.x,
            -Math.sin(neutral * read.turn),
          ),
    );
  };
}
