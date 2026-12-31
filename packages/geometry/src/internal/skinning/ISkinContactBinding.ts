import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { ISkinMiss } from "./ISkinMiss";

/** Pure-geometry skin contact & corrective displacement binding. */
export interface ISkinContactBinding {
  readonly restBones: readonly IAutoMovieResolvedBone[];
  readonly hasContact: boolean;
  readonly hasCorrectives: boolean;
  /** Compute posed rest-space displacements into caller-owned buffers. */
  evaluate(input: {
    readonly bones: readonly IAutoMovieResolvedBone[];
    readonly weights?: readonly (number | undefined)[];
    readonly outPositions: Float32Array;
    readonly outNormals?: Float32Array;
  }): {
    /** Regions whose fields overlap in the pose. */
    readonly regions: number;
    /**
     * Vertices that contact or strain displaces in the pose. A skin with correctives alone
     * answers how many vertices they can move in any pose, also at rest.
     */
    readonly displacedCount: number;
    /** What the surface does not meet of its strain, contact and correctives. Absent where it meets all. */
    readonly missed?: ISkinMiss;
  };
}
