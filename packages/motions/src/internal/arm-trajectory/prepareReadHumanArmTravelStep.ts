import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A probe's travel between two waypoints of an arm's trajectory, read against
 * the arm's own base: the shoulder's parent, which a carried body (a rider, a
 * passenger, a walker's trunk) moves with its carrier. A path's speed bound
 * and its length are the arm's own motion, so a car cruising at 6 m/s charges
 * nothing to the arm riding in it; read in the world, every arm in a moving
 * carrier breaks the bound whatever it does, and slowing the action never
 * slows the carrier (Hollerbach's time scaling holds only for motion relative
 * to the base). The clearance reads a probe against a moving shape the same
 * way (`HumanArmTrajectoryPairs.relative`).
 *
 * A probe's step from one waypoint to the next, against the arm's base: its
 * place in the later base frame less its place in the earlier one, turned
 * into the later waypoint's world orientation.
 * Parameter from: The earlier waypoint's frame.
 * Parameter to: The later waypoint's frame.
 * Returns: The reader of the step, world metres in the later base's orientation,
 * from the probe's world point at the earlier waypoint and at the later one.
 */
export function prepareReadHumanArmTravelStep(
  from: IAutoMovieMotionHumanArmGeometry.IFrame,
  to: IAutoMovieMotionHumanArmGeometry.IFrame,
): (p: IAutoMovieVector3, q: IAutoMovieVector3) => IAutoMovieVector3 {
  const earlier = prepareLocal(from);
  const later = prepareLocal(to);
  const turn: IAutoMovieQuaternion = to.parent.rotation;
  return (p: IAutoMovieVector3, q: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      turn,
      AutoMovieEngineVector3.subtract(later(q), earlier(p)),
    );
}

/**
 * A world point's place in a waypoint's base frame.
 */
function prepareLocal(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): (x: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.parent.rotation,
  );
  const origin: IAutoMovieVector3 = frame.parent.position;
  return (x: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(x, origin),
    );
}
