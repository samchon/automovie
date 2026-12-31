import type { IMetaballReach } from "./IMetaballReach";

/** Find the largest absolute coordinates of a mesh and where they are. */
export function measureMetaballReach(
  positions: readonly number[],
  indices: readonly number[],
): IMetaballReach {
  let points: number = 0;
  let point: number = 0;
  for (let i: number = 0; i < positions.length; ++i) {
    const size: number = Math.abs(positions[i]!);
    if (size > points) {
      points = size;
      point = Math.floor(i / 3);
    }
  }
  let faces: number = 0;
  let face: number = 0;
  for (let i: number = 0; i < indices.length; ++i) {
    const at: number = 3 * indices[i]!;
    const size: number = Math.max(
      Math.abs(positions[at]!),
      Math.abs(positions[at + 1]!),
      Math.abs(positions[at + 2]!),
    );
    if (size > faces) {
      faces = size;
      face = Math.floor(i / 3);
    }
  }
  return { points, point, faces, face };
}
