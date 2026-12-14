import {
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Highest support above the inward-facing socket, absent without head shapes. */
export function readHelmetCrownHeight(
  socket: IAutoMovieRigidTransform,
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): number | undefined {
  const project: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(socket);
  let height: number | undefined;
  for (const { bone, pose, shapes } of colliders) {
    if (bone !== "head") continue;
    const at: IAutoMovieRigidTransform = project(pose);
    for (const shape of shapes) {
      const bounds: ReturnType<ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>> =
        AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(at);
      if (height === undefined || -bounds.min.y > height) height = -bounds.min.y;
    }
  }
  return height;
}
