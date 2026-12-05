import type { IAutoMovieRigidTransform } from "@automovie/interface";
import type { AutoMovieEngineMotionPath } from "../../motion/AutoMovieEngineMotionPath";

import type { AutoMovieEngineMotionMechanism } from "../../motion/AutoMovieEngineMotionMechanism";

/**
 * Prepares the placing of a part along a path by its leader's value, such as a
 * cable car by its winch.
 */
export function mechanismPrepareAlong(
  props: AutoMovieEngineMotionMechanism.IAlong,
): (value: number) => IAutoMovieRigidTransform {
  // Jolt's path constraint holds the body at a path fraction; here the
  // fraction is the leader's value scaled to metres of arc length
  // (JoltPhysics 7f019b7, Jolt/Physics/Constraints/PathConstraint.cpp).
  const { path, ratio }: AutoMovieEngineMotionMechanism.IAlong = props;
  const offset: number = props.offset ?? 0;
  return (value: number): IAutoMovieRigidTransform => {
    const sample: AutoMovieEngineMotionPath.ISample = path.at(
      offset + ratio * value,
    );
    return { position: sample.point, rotation: sample.rotation };
  };
}
