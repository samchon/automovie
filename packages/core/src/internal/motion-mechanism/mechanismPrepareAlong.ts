import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieCoreMotionMechanism } from "../../motion/evaluation/AutoMovieCoreMotionMechanism";
import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";

/**
 * Prepares the placing of a part along a path by its leader's value, such as a
 * cable car by its winch.
 */
export function mechanismPrepareAlong(
  props: AutoMovieCoreMotionMechanism.IAlong,
): (value: number) => IAutoMovieRigidTransform {
  // Jolt's path constraint holds the body at a path fraction; here the
  // fraction is the leader's value scaled to metres of arc length
  // (JoltPhysics 7f019b7, Jolt/Physics/Constraints/PathConstraint.cpp).
  const { path, ratio }: AutoMovieCoreMotionMechanism.IAlong = props;
  const offset: number = props.offset ?? 0;
  return (value: number): IAutoMovieRigidTransform => {
    const sample: AutoMovieCoreMotionPath.ISample = path.at(
      offset + ratio * value,
    );
    return { position: sample.point, rotation: sample.rotation };
  };
}
