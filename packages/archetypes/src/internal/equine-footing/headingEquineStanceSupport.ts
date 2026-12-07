import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { UP } from "../world-axes/UP";

/**
 * The yaw of a trunk motion: the turn about the vertical that carries +Z onto
 * the trunk's forward direction projected on the floor.
 * @param motion The trunk's motion.
 * @returns The heading rotation; the identity for an unturned trunk.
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
  return AutoMovieEngineQuaternion.prepareAxisAngle(UP)(
    (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
  );
}
