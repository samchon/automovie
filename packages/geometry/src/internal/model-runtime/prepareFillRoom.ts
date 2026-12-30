import type { IAutoMovieModelPart } from "@automovie/interface";

import { tessellateToMesh } from "../primitive-meshing/tessellateToMesh";
import { identity } from "../rigid-transforms/transform/identity";
import { inverse, rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import { fillVessel } from "../vessel-contents/fillVessel";
import { isClosedOrientedMesh } from "../vessel-contents/isClosedOrientedMesh";

/** Read the same closed volume and local up direction for depth and mass. */
export function prepareFillRoom(
  { geometry, transform }: Pick<IAutoMovieModelPart, "geometry" | "transform">,
) {
  const mesh = geometry.type === "primitive"
    ? tessellateToMesh(geometry.shape)
    : geometry.type === "mesh" ? geometry.mesh : null;
  if (!mesh) return null;
  const { positions } = mesh;
  const indices = mesh.indices ??
    Uint32Array.from({ length: positions.length / 3 }, (_, index) => index);
  if (!isClosedOrientedMesh(positions, indices)) return null;
  const room = fillVessel({ positions, indices });
  // Vessel volume must be strictly positive and bounded.
  if (room && room.volume > 0 && room.volume < Infinity) {
    // Closed positive volume.
  } else return null;
  const { translation, rotation } = transform ?? identity();
  const up = rotateVector(inverse(rotation), { x: 0, y: 1, z: 0 });
  // Mass-only requests need no bottom plane. All depths of this placed
  // room use the same referenced vertices and the same local up vector.
  let bottom: number | undefined;
  let first: { depth: number; share: number } | undefined;
  let others: Map<number, number> | undefined;
  return {
    room, translation, rotation, up,
    shareAtDepth(depth: number): number {
      if (first?.depth === depth) return first.share;
      const known = others?.get(depth);
      if (known !== undefined) return known;
      if (bottom === undefined) {
        bottom = Infinity;
        for (let i: number = 0; i < indices.length; ++i) {
          const offset: number = 3 * indices[i]!;
          const height: number = up.x * positions[offset]! +
            up.y * positions[offset + 1]! + up.z * positions[offset + 2]!;
          if (height < bottom) bottom = height;
        }
      }
      const share = bottom === Infinity ? 0 : room.holds(up, scale(up, bottom + depth));
      if (first === undefined) first = { depth, share };
      else (others ??= new Map()).set(depth, share);
      return share;
    },
  };
}
