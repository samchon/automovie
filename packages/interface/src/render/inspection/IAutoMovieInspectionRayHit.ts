import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieDetailedMeshRayHit } from "../../geometry/ray/IAutoMovieDetailedMeshRayHit";

/**
 * One geometric hit in a posed world snapshot.
 *
 * Triangle numbers start at zero per mesh and count complete triangles in
 * admitted draw ranges, in group order. They can differ from source buffer
 * offsets. Facing and normal follow world winding even for mirrored meshes.
 */
export interface IAutoMovieInspectionRayHit extends IAutoMovieDetailedMeshRayHit {
  /** Inspection path of the mesh. */
  path: string;

  /** Name of the direct child of the scene containing this mesh. */
  node: string;

  /** Vertex indices in the source geometry, in barycentric order. */
  vertices: [number, number, number];

  /** World position in metres. */
  point: IAutoMovieVector3;

  /** Unit geometric normal before shading. */
  normal: IAutoMovieVector3;

  /** Material name, or null for an unnamed material. */
  material: string | null;

  /** Three.js material type. */
  materialType: string;

  /** True for a material with neither blending nor transmission. */
  opaque: boolean;
}
