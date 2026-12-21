import { AutoMovieGeometryMeshInspectionOperations, AutoMovieGeometryMeshTopologyOperations } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieMeshPiece } from "@automovie/interface";

/**
 * Check the actual delivered shell. Join exactly coincident float32 seams.
 * A proximity weld could conceal a small open slit in an optical boundary.
 * Require one outward-oriented closed component. This topology check cannot
 * certify a surface against self-intersections or a renderer's optical law.
 */
export function isClosedGltfVolume(
  mesh: IAutoMovieMesh,
  positions: Float32Array,
): boolean {
  const indices: number[] = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf(
    mesh,
    "volume",
  );
  // Use a nearby reference point for the signed tetrahedral volume sum.
  const origin: number = 3 * indices[0]!;
  const ox: number = positions[origin]!;
  const oy: number = positions[origin + 1]!;
  const oz: number = positions[origin + 2]!;
  let sixVolume: number = 0;
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]! * 3;
    const b: number = indices[i + 1]! * 3;
    const c: number = indices[i + 2]! * 3;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const x: number = positions[b]! - ax;
    const y: number = positions[b + 1]! - ay;
    const z: number = positions[b + 2]! - az;
    const u: number = positions[c]! - ax;
    const v: number = positions[c + 1]! - ay;
    const w: number = positions[c + 2]! - az;
    const nx: number = y * w - z * v;
    const ny: number = z * u - x * w;
    const nz: number = x * v - y * u;
    if (nx === 0 && ny === 0 && nz === 0) return false;
    sixVolume += nx * (ax - ox) + ny * (ay - oy) + nz * (az - oz);
  }
  // Detect overflow of the signed tetrahedral volume sum.
  if (sixVolume <= 0 || sixVolume === Infinity) return false;
  const pieces: IAutoMovieMeshPiece[] = AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(
    { ...mesh, indices, positions: Array.from(positions) },
    false,
    "exact-position",
  );
  return pieces.length === 1 && pieces[0]!.manifold && pieces[0]!.faces >= 4
    && pieces[0]!.consistentlyWound && pieces[0]!.boundaryLoops === 0;
}
