import { AutoMovieGeometryMeshInspectionOperations as Mesh } from "@automovie/geometry";

import type { IHumanSkinStageObserver } from "./IHumanSkinStageObserver";

/**
 * Share one triangle fan between the targets of one rest surface. A kept
 * stage or an absent joint may leave it with no target to read at all.
 */
export function prepareHumanTargetShape(
  surface: Parameters<typeof Mesh.prepareMorphTargetShape>[0],
  observe?: IHumanSkinStageObserver["onSubStage"],
): ReturnType<typeof Mesh.prepareMorphTargetShape> {
  let shape: ReturnType<typeof Mesh.prepareMorphTargetShape> | undefined;
  return (shift, moved, pose, slot) => {
    if (shape === undefined) {
      const start: number = observe === undefined ? 0 : performance.now();
      shape = Mesh.prepareMorphTargetShape(surface);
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
