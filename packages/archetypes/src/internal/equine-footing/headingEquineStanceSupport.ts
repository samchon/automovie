import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * The yaw of a trunk motion: the turn about the vertical that carries +Z onto
 * the trunk's forward direction projected on the floor.
 * Parameter motion: The trunk's motion.
 * Returns: The heading rotation; the identity for an unturned trunk.
 */
export function headingEquineStanceSupport(
  motion: AutoMovieArchetypeFrame.IMotion,
): IAutoMovieQuaternion {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    motion.rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
  );
}
