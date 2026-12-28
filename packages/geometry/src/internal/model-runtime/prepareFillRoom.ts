import type { IAutoMovieModelPart } from "@automovie/interface";

import { tessellateToMesh } from "../primitive-meshing/tessellateToMesh";
import { identity } from "../rigid-transforms/transform/identity";
import { inverse, rotateVector } from "../rotation/quaternion";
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
  return { room, positions, indices, translation, rotation, up };
}
