import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * The turn that carries a direction read in the later waypoint's base
 * orientation onto the earlier waypoint's, for the earlier point's share of a
 * step's gradient: the earlier base's rotation after the later one's
 * inverse.
 * Parameter from: The earlier waypoint's frame.
 * Parameter to: The later waypoint's frame.
 * Returns: The turn.
 */
export function readHumanArmTravelBack(
  from: Pick<IAutoMovieMotionHumanArmGeometry.IFrame, "parent">,
  to: Pick<IAutoMovieMotionHumanArmGeometry.IFrame, "parent">,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.multiply(
    from.parent.rotation,
    AutoMovieEngineQuaternion.inverse(to.parent.rotation),
  );
}
