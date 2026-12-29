import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { sumDoubledArea } from "../planar-area/sumDoubledArea";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { identity } from "../rigid-transforms/transform/identity";

/** Project each triangle once. Clip both windings, counting the larger side of a sheet. */
export function facingArea(
  part: Pick<IAutoMovieModelPart, "id" | "geometry" | "transform">,
  project: (point: IAutoMovieVector3) => IAutoMovieVector3,
): (clips: readonly ((ring: IAutoMovieVector3[]) => IAutoMovieVector3[])[]) => number {
  const { rotation, translation, scale } = part.transform ?? identity();
  const point = preparePoint({ position: translation, rotation });
  const mesh = realizeGeometry(part.geometry, "complete").mesh;
  const { positions } = mesh;
  const points: IAutoMovieVector3[] = [];
  for (let i = 0; i < positions.length; i += 3)
    points.push(project(point({
      x: positions[i]! * scale.x, y: positions[i + 1]! * scale.y, z: positions[i + 2]! * scale.z,
    })));
  const indices = triangleIndicesOf(mesh, part.id);
  return (clips) => {
    let front = 0;
    let back = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const triangle = [points[indices[i]!]!, points[indices[i + 1]!]!, points[indices[i + 2]!]!];
      for (const clip of clips) {
        const area = sumDoubledArea(clip(triangle), "x", "z") / 2;
        if (area > 0) front += area;
        else back -= area;
      }
    }
    return Math.max(front, back);
  };
}
