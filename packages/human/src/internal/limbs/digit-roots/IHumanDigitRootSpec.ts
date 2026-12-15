import type { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";

/**
 * Injectable root-attachment specification for merging one digit family onto
 * its parent limb dome (`AutoMovieHumanRootMerge`).
 *
 * Anatomical and geometric basis:
 * - Extends the digit proximally along its phalangeal/metacarpal path into the
 *   parent limb (`root.station`, `root.bury`), scaling the four cardinal
 *   reaches (`+u, +v, -u, -v`) by `root.reach` so diving sides cross cleanly
 *   under the limb wall while outer border digits stay nearly flush (`~1`).
 * - Supplies phase-indexed circumferential G2 blend chords (`chords`, mm):
 *   broad over the dorsal knuckle where parent and child run continuously,
 *   narrow in interdigital webs (`<= half inter-digit clearance`).
 * - Optional `places` register nearly tangential rays (such as the thumb
 *   metacarpal or fifth toe) at explicit signed clearances against the parent
 *   limb wall.
 *
 * Provisional limitation: per-digit chord tables and registration offsets in
 * specimen presets are `ESTIMATE` values checked on single-specimen renders
 * and 10 % anthropometric sweeps; future revisions should derive web chords
 * directly from realized interdigital gap and surface curvature radii.
 */
export interface IHumanDigitRootSpec {
  /** Digit family identifier (e.g., `"finger.index"`, `"toe.big"`). */
  readonly digit: string;
  /** Buried proximal root extension parameters in reference-pose mm. */
  readonly root: AutoMovieHumanRootMerge.IRoot;
  /** Circumferential G2 blend chords at uniformly spaced digit phases, mm. */
  readonly chords: readonly number[];
  /** Optional wall-registration offsets for rays lying nearly tangential to the parent limb. */
  readonly places?: readonly AutoMovieHumanRootMerge.IPlace[];
}
