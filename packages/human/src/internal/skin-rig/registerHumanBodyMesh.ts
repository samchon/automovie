import type { IAutoMovieConstructionRealization } from "@automovie/interface";

/**
 * Change a body-law realization from +Z left to +Z right. Both meshes use
 * metres. Reverse each triangle once to preserve its outward normal.
 * Owner indices and material coordinates stay on the original charts.
 */
export function registerHumanBodyMesh(
  mesh: IAutoMovieConstructionRealization.IMesh,
): IAutoMovieConstructionRealization.IMesh {
  const positions = mesh.positions.slice();
  const indices = mesh.indices.slice();
  for (let z = 2; z < positions.length; z += 3) positions[z] = -positions[z]!;
  for (let b = 1; b < indices.length; b += 3) {
    const value = indices[b]!;
    indices[b] = indices[b + 1]!;
    indices[b + 1] = value;
  }
  return {
    positions,
    indices,
    owners: mesh.owners.slice(),
    coordinates: mesh.coordinates.slice(),
  };
}
