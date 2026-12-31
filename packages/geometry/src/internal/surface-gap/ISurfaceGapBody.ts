import type { IAutoMovieHeightRule, IAutoMovieRigidTransform } from "@automovie/interface";

import type { ISeparationCore } from "../shape-separation/ISeparationCore";

/** A solid or a surface in the form in which gaps are read, in the frame that places it. */
export interface ISurfaceGapBody {
  /** Mesh-local index and bounds when the public enclosing ball is in link space. */
  readonly local?: ISurfaceGapBody;
  /** Placement of a mesh index in its link. The index retains the original mesh coordinates. */
  readonly frame?: IAutoMovieRigidTransform;
  /**
   * A tree of boxes over the parts, eight numbers for each node: the least and the greatest corner,
   * then for a leaf its first part and how many it holds, and for a branch the number of its second
   * child and 0. The first child follows its parent.
   */
  readonly nodes: Float64Array;
  /** For each node the one that follows after all below it, or the number of nodes after the last. */
  readonly skips: Int32Array;
  /** The convex parts in the order of the leaves, or `null` where they are triangles. */
  readonly cores: readonly ISeparationCore[] | null;
  /** The corners of the triangles in that order, nine numbers each. */
  readonly corners: Float64Array;
  /** What lies in the triangles: nothing, the volume that they bound, or all that is below them. */
  readonly holds: "nothing" | "volume" | "ground";
  /** One point of each connected part, three numbers each. */
  readonly seeds: Float64Array;
  /** Height at which the triangles of a ground end. The ground goes on below. `null` for all else. */
  readonly floor: number | null;
  /** Centre and radius of a ball around all parts. */
  readonly centre: Float64Array;
  readonly reach: number;
  /** Metres between the triangles and the surface they stand for at most. */
  readonly spread: number;
  /**
   * The height grid that the triangles of a ground with an inside stand for. It tells how far the normal
   * of that ground is off theirs. Absent for all else, also for a face without a depth.
   */
  readonly grid?: IAutoMovieHeightRule.IHeightfield;
}
