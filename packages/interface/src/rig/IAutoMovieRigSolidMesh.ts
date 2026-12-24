import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";

/**
 * A surface of triangles, for a shape that is not convex.
 *
 * A closed mesh bounds a volume. An open one is a surface without an inside,
 * so depth and containment cannot be asked of it.
 */
export interface IAutoMovieRigSolidMesh {
  /** The variant. */
  readonly kind: "mesh";

  /** Id among the solids of the rig. */
  readonly id: string;

  /** Id of a material of the rig. */
  readonly material: string;

  /** Placement in the link. */
  readonly transform: IAutoMovieRigidTransform;

  /** Vertices as x, y, z in turn, metres, in the solid's axes. */
  readonly positions: Float64Array;

  /** Three vertex numbers for each triangle, counterclockwise from outside. */
  readonly indices: Uint32Array;

  /** Whether the triangles bound a volume. */
  readonly closed: boolean;
}
