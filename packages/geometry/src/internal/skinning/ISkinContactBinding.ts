import type {
  IAutoMovieHelperPose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/** Pure-geometry skin contact & corrective displacement binding. */
export interface ISkinContactBinding {
  readonly restBones: readonly IAutoMovieResolvedBone[];
  readonly hasContact: boolean;
  readonly hasCorrectives: boolean;
  /** Compute posed rest-space displacements into caller-owned buffers. */
  evaluate(input: {
    readonly bones: readonly IAutoMovieResolvedBone[];
    readonly weights?: readonly (number | undefined)[];
    readonly helpers?: readonly IAutoMovieHelperPose[];
    readonly outPositions: Float32Array;
    readonly outNormals?: Float32Array;
  }): { readonly regions: number; readonly displacedCount: number };
}
