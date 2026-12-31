import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The corners of one rigid part where its rig holds it at rest, in the frame of the model.
 *
 * @param depth Factor on the part's own Z axis, as an output that scales it gives.
 */
export function placePolygonPart(
  model: IAutoMovieModel,
  id: string,
  depth: number = 1,
): { part: IAutoMovieModelPart; mesh: IAutoMovieMesh; corners: readonly IAutoMovieVector3[] } {
  const { root, rig } = model.rig!;
  const frames: Map<string, IAutoMovieRigidTransform> = new Map([
    [rig.links[0]!.id, root],
  ]);
  for (const { parent, child, frame } of rig.joints!)
    frames.set(child, AutoMovieGeometryRigidTransform.prepareCompose(frames.get(parent)!)(frame));
  const part: IAutoMovieModelPart = model.parts.find((one) => one.id === id)!;
  if (part.geometry.type !== "mesh") throw new Error(`${id} has no mesh.`);
  const { mesh } = part.geometry;
  const place = AutoMovieGeometryRigidTransform.preparePoint(frames.get(part.attachedBone!)!);
  const offset: IAutoMovieVector3 = part.transform?.translation ?? { x: 0, y: 0, z: 0 };
  const corners: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < mesh.positions.length; i += 3)
    corners.push(place(AutoMovieGeometryVector3.add(offset, {
      x: mesh.positions[i]!,
      y: mesh.positions[i + 1]!,
      z: mesh.positions[i + 2]! * depth,
    })));
  return { part, mesh, corners };
}
