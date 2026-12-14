import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The relations a probe of two legs' clearance is read through
 * (`walkLegClearance.prepare`): a point's place relative to a posed bone and
 * its depth inside a shape.
 */

/**
 * Carry probes from one placed segment's frame into another's.
 * Parameter a: The source segment's current placement.
 * Parameter b: The target segment's current placement.
 * Returns: A source-local to target-local probe reader for this pair reading.
 */
export function prepareWalkLegBindingRelative(
  a: Pick<IAutoMovieMotionHumanColliders.IPlaced, "pose">,
  b: Pick<IAutoMovieMotionHumanColliders.IPlaced, "pose">,
): (probe: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    b.pose.rotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    inverse,
    AutoMovieCoreVector3.subtract(a.pose.position, b.pose.position),
  );
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    inverse,
    a.pose.rotation,
  );
  return (probe: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      offset,
      AutoMovieCoreQuaternion.rotateVector(rotation, probe),
    );
}
