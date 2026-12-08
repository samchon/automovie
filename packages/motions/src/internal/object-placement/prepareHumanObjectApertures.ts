import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionObstacleAperture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanObjectFrame } from "./prepareHumanObjectFrame";

/** Place admitted apertures in affordance order with their horizontal width axes. */
export function prepareHumanObjectApertures(
  model: IAutoMovieMotionHumanObject.IModel,
): (
  placement: IAutoMovieMotionHumanObject.IPlacement,
) => IAutoMovieMotionObstacleAperture[] {
  const affordances: readonly IAutoMovieAffordance[] =
    model.affordances ?? [];
  const frame: ReturnType<typeof prepareHumanObjectFrame> = prepareHumanObjectFrame();
  return (
    placement: IAutoMovieMotionHumanObject.IPlacement,
  ): IAutoMovieMotionObstacleAperture[] => {
    const placed: IAutoMovieRigidTransform = frame(placement);
    const out: IAutoMovieMotionObstacleAperture[] = [];
    for (const affordance of affordances) {
      if (
        affordance.kind !== "aperture" ||
        affordance.width === undefined ||
        affordance.height === undefined
      )
        continue;
      const local: IAutoMovieAffordance["frame"] = affordance.frame;
      const origin: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        local.translation,
      );
      const x: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        AutoMovieEngineQuaternion.rotateVector(local.rotation, {
          x: 1,
          y: 0,
          z: 0,
        }),
      );
      const level: number = Math.hypot(x.x, x.z);
      // A vertical width axis can acquire a horizontal component from rounding.
      if (level <= 1e-9) continue;
      out.push({
        id: affordance.id,
        at: {
          x: placed.position.x + origin.x,
          y: placed.position.y + origin.y,
          z: placed.position.z + origin.z,
        },
        across: { x: x.x / level, y: 0, z: x.z / level },
        width: affordance.width,
        height: affordance.height,
      });
    }
    return out;
  };
}
