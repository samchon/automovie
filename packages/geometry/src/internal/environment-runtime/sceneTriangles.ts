import type { IAutoMovieModel, IAutoMovieVector3 } from "@automovie/interface";

import { tessellate } from "../primitive-meshing/tessellate";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { identity } from "../rigid-transforms/transform/identity";

/**
 * Give the triangles of a drawn model in its own frame at rest.
 *
 * @param missing Hears of a part whose faces are not there to be read.
 */
export function sceneTriangles(
  scene: Pick<IAutoMovieModel, "id" | "parts">, missing: (part: string) => void,
): [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3][] {
  const faces: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3][] = [];
  for (const { id, geometry, transform } of scene.parts) {
    if (geometry.type !== "mesh" && geometry.type !== "primitive") {
      missing(id);
      continue;
    }
    const { positions, indices } = geometry.type === "mesh"
      ? geometry.mesh
      : tessellate(geometry.shape);
    const pose = transform ?? identity();
    const point = preparePoint({
      position: pose.translation,
      rotation: pose.rotation,
    });
    const vertices: IAutoMovieVector3[] = [];
    for (let i = 0; i < positions.length; i += 3) vertices.push(point({ x: positions[i]! * pose.scale.x,
      y: positions[i + 1]! * pose.scale.y, z: positions[i + 2]! * pose.scale.z }));
    for (let i = 0; i < (indices?.length ?? vertices.length); i += 3)
      faces.push([vertices[indices?.[i] ?? i]!, vertices[indices?.[i + 1] ?? i + 1]!, vertices[indices?.[i + 2] ?? i + 2]!]);
  }
  return faces;
}
