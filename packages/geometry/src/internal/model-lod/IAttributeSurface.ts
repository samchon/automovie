import type { INearestSurfacePoint } from "../mesh-nearest/INearestSurfacePoint";

/** The triangles of one of two surfaces that share their vertex streams. */
export interface IAttributeSurface {
  /** Three vertices of the shared streams per triangle. */
  readonly triangles: ArrayLike<number>;

  /** Whether the surface has the triangle of three vertices, in any order. */
  readonly has: (a: number, b: number, c: number) => boolean;

  /** The point nearest to a place, or null on a surface without triangles. */
  readonly nearest: (point: ArrayLike<number>) => INearestSurfacePoint | null;
}
