import type { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";

/**
 * Prepared per-triangle AABBs, unit normals, and lazy BVH slot for one side
 * (`source` or `reduced`) of reduced-mesh certification.
 */
export interface IPreparedReductionSurface {
  readonly side: "source" | "reduced";
  readonly count: number;
  readonly verts: Int32Array;
  readonly aabb: Float64Array;
  readonly normals: Float64Array;
  index?: {
    readonly tree: ReturnType<typeof buildFastWindingBvh>;
    readonly bounds: Float64Array;
    readonly pending: Int32Array;
  };
}
