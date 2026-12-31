import type { IAutoMovieResolvedBone } from "@automovie/interface";

/** The rest partition and the independent pose evaluator that used it. */
export interface IPreparedFoldOffsets {
  /** Dense physical point number per render vertex in first occurrence order. */
  readonly groups: Int32Array;

  /** Rest displacements in metres, valid until the next pose. */
  readonly offsets: (posed: readonly IAutoMovieResolvedBone[]) => Float64Array;

  /**
   * Greatest distance, metres, by which a posed vertex stays short of its fairing at the last
   * pose, because its joints press the skin nearly flat there. Zero where all reach it.
   */
  readonly short: number;
}
