import { AutoMovieEnginePhysics, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { IAutoMovieMotionHumanColliders, IAutoMovieRigidTransform } from "@automovie/interface";

/** Highest displayed head support above a helmet socket whose +Y points inward. */
export function readHelmetCrownHeight(
  socket: IAutoMovieRigidTransform,
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): number {
  const project: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(socket);
  let height: number = -Infinity;
  for (const { bone, pose, shapes } of colliders) {
    if (bone !== "head") continue;
    const at: IAutoMovieRigidTransform = project(pose);
    for (const shape of shapes) {
      const bounds: ReturnType<ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>> =
        AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(at);
      height = Math.max(height, -bounds.min.y);
    }
  }
  return height;
}
