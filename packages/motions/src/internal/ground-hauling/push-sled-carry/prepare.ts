import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieResolvedBone, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IFrame as IPushSledCarryFrame } from "./IFrame";
import { heading } from "./heading";
import type { IHold as IPushSledCarryHold } from "./IHold";

/*
 * Carry the two grips of a floor load by one already resolved chest frame. Only
 * heading turns the load; its grip and elbow points keep their original heights
 * while the walk's chest translates and turns across the floor.
 */

/**
 * Prepare the arrival frame for all grasp samples and runtime hands.
 * Parameter arrived: The fixed chest frame at grip closure.
 * Returns: A carrier of a hold onto an actual current chest frame and its yaw
 * turn.
 */
export function prepare(
  arrived: IAutoMovieResolvedBone,
): (chest: IAutoMovieResolvedBone) => IPushSledCarryFrame {
  const facing: number = heading(arrived.worldRotation);
  // The turn about world up, the same axis at every chest.
  const about: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return (chest: IAutoMovieResolvedBone): IPushSledCarryFrame => {
    const turn: IAutoMovieQuaternion = about(
      heading(chest.worldRotation) - facing,
    );
    function moved(point: IAutoMovieVector3): IAutoMovieVector3 {
      const carried: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        chest.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(point, arrived.worldPosition),
        ),
      );
      return { x: carried.x, y: point.y, z: carried.z };
    }
    return {
      hold: (hold: IPushSledCarryHold): IPushSledCarryHold => ({
        wrist: {
          point: moved(hold.wrist.point),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(turn, hold.wrist.rotation),
          ),
        },
        bend: moved(hold.bend),
      }),
      turn,
    };
  };
}
