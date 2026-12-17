import type {
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { IAssemblyContactPart } from "./IAssemblyContactPart";

/** Capture one requested rigid placement. Never infer a solid from a display mesh. */
export function readAssemblyContactPart(
  id: string,
  part: IAutoMovieModelPart | null | undefined,
  cells: AutoMovieArchetypeConvexCell.Table | undefined,
): IAssemblyContactPart | string {
  if (part === undefined) return `Missing part ${id}`;
  if (part === null) return `Ambiguous part ${id}`;
  if (part.attachedBone !== null) return `Unresolved bone on ${id}`;
  const frame: IAutoMovieModelPart["transform"] = part.transform;
  const pose: IAutoMovieRigidTransform = frame === null
    ? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
    : { position: { ...frame.translation }, rotation: { ...frame.rotation } };
  if (frame !== null) {
    const { scale } = frame;
    if (scale.x !== 1 || scale.y !== 1 || scale.z !== 1)
      return `Unsupported scale on ${id}`;
    const { position: t, rotation: q } = pose;
    const norm: number = Math.hypot(q.x, q.y, q.z, q.w);
    if (
      ![t.x, t.y, t.z, norm].every(Number.isFinite) ||
      Math.abs(norm - 1) > 64 * Number.EPSILON
    )
      return `Invalid rigid frame on ${id}`;
  }
  const { geometry } = part;
  const cell: AutoMovieArchetypeConvexCell.ICell | undefined = cells?.get(id);
  if (cell !== undefined && cell.geometry !== geometry)
    return `Mismatched convex cell on ${id}`;
  if (geometry.type !== "primitive") {
    if (geometry.type !== "mesh" || cell === undefined ||
      geometry.mesh.skin !== null || geometry.mesh.partSkin !== undefined ||
      (geometry.mesh.targets?.length ?? 0) !== 0)
      return `No admitted rigid convex cell on ${id}`;
    return { id, geometry, cell, generation: cell, pose, proxy: false };
  }
  const input: IAutoMoviePrimitiveShape = geometry.shape;
  const { type } = input;
  let shape: Exclude<IAutoMoviePrimitiveShape, { type: "plane" }>;
  switch (type) {
    case "box":
      shape =
        { type: "box", width: input.width, height: input.height, depth: input.depth };
      break;
    case "sphere":
      shape = { type: "sphere", radius: input.radius };
      break;
    case "capsule":
    case "cylinder":
    case "cone":
      shape = { type, height: input.height, radius: input.radius };
      break;
    case "plane":
      return `No closed solid on ${id}`;
  }
  const sizes: number[] = shape.type === "box"
    ? [shape.width, shape.height, shape.depth]
    : shape.type === "sphere"
      ? [shape.radius]
      : [shape.radius, shape.height];
  if (sizes.some((v: number): boolean => !Number.isFinite(v) || v <= 0))
    return `Invalid dimensions on ${id}`;
  return {
    id,
    geometry: { type: "primitive", shape },
    cell,
    generation: geometry,
    pose,
    proxy: shape.type === "cone" || shape.type === "cylinder",
  };
}
