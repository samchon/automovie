import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { IHumanSkinStageObserver } from "./IHumanSkinStageObserver";

/**
 * Share one triangle fan between the targets of one rest surface. A kept
 * stage or an absent joint may leave it with no target to read at all.
 */
export function prepareHumanTargetShape(
  surface: Parameters<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>[0],
  observe?: IHumanSkinStageObserver["onSubStage"],
): ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape> {
  let shape: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape> | undefined;
  return (shift, moved, pose, slot) => {
    if (shape === undefined) {
      const start: number = observe === undefined ? 0 : performance.now();
      shape = AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape(surface);
      observe?.({
        stage: "faceUnits",
        subStage: "targetShapeFan",
        milliseconds: performance.now() - start,
        counts: {
          fanVertices: surface.positions.length / 3,
          fanIndices: surface.indices.length,
        },
      });
    }
    return shape(shift, moved, pose, slot);
  };
}
