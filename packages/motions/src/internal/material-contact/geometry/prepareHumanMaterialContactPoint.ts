import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import { prepareHumanMaterialContactLocal } from "./prepareHumanMaterialContactLocal";

/**
 * Project an already-posed physical effector onto the face, returning its
 * signed clearance when the projected point is inside the finite outline.
 */
export function prepareHumanMaterialContactPoint(
  face: IHumanMaterialContactFace,
): (
  worldPoint: IAutoMovieVector3,
) =>
  | Pick<IAutoMovieMotionHumanContactWindow.IMaterial, "point" | "clearance">
  | undefined {
  const local = prepareHumanMaterialContactLocal(face);
  const edges = face.outline.map((a: IAutoMovieVector3, i: number) => {
    const b: IAutoMovieVector3 = face.outline[(i + 1) % face.outline.length]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    return {
      a,
      b,
      dx,
      dz,
      reach: 32 * Number.EPSILON * Math.hypot(dx, dz),
      minX: Math.min(a.x, b.x),
      maxX: Math.max(a.x, b.x),
      minZ: Math.min(a.z, b.z),
      maxZ: Math.max(a.z, b.z),
    };
  });
  return (
    worldPoint: IAutoMovieVector3,
  ):
    | Pick<IAutoMovieMotionHumanContactWindow.IMaterial, "point" | "clearance">
    | undefined => {
    const inFace: IAutoMovieVector3 = local(worldPoint);
    let inside: boolean = false;
    for (const { a, b, dx, dz, reach, minX, maxX, minZ, maxZ } of edges) {
      const cross: number = dx * (inFace.z - a.z) - dz * (inFace.x - a.x);
      if (
        Math.abs(cross) <= reach &&
        inFace.x >= minX &&
        inFace.x <= maxX &&
        inFace.z >= minZ &&
        inFace.z <= maxZ
      ) {
        inside = true;
        break;
      }
      if (
        a.z > inFace.z !== b.z > inFace.z &&
        inFace.x < a.x + (dx * (inFace.z - a.z)) / dz
      )
        inside = !inside;
    }
    return inside
      ? { point: { x: inFace.x, y: 0, z: inFace.z }, clearance: inFace.y }
      : undefined;
  };
}
