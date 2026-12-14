import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import type { IHumanShapeScatter } from "./IHumanShapeScatter";

/**
 * The complete per-slider-update payload handed from the human side's
 * analytic evaluation to the render side's rest-shape update: the sparse
 * rest-position scatter over the fixed master topology plus the exact
 * skeleton rest frames.
 *
 * The human side produces it per slider drag from the native fields alone —
 * `extractHumanNativeSkeleton` for `skeleton` and the Mode-A evaluator's
 * `evaluate` for `shape` — with no construction realization, skin re-transfer
 * or re-binding. The render side scatters `shape.positions` into its region
 * geometries through its stored per-piece source-vertex maps, recomputes
 * area-weighted normals, and refreshes each bone's rest transform and the
 * skeleton's inverse bind matrices from `skeleton.frames` (millimetres;
 * divide origins by 1000 for the render side's metres).
 *
 * Uncovered vertices (unmapped owners, relief windows) keep their master
 * rest positions during a drag; exact relief and port-band surfaces are the
 * commit-time re-realization's scope, not this payload's.
 */
export interface IHumanParametricUpdate {
  /** The rest-position scatter over the fixed master topology. */
  shape: IHumanShapeScatter;

  /** The exact skeleton rest configuration of the same fields. */
  skeleton: {
    /**
     * Every segment's rest frame in the figure frame by segment name,
     * millimetres: the joint centres and orientations the render skeleton's
     * bones and inverse bind matrices derive from.
     */
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
  };
}
