import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSymmetry,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A symmetry of one body through which a statement is read. */
export interface IMirror {
  /** Id of the body. */
  readonly id: string;

  /** Number of the body. */
  readonly body: number;

  /** The numbered names of its rig. */
  readonly layout: AutoMovieGeometryRigReadingOperations.IRigLayout;

  /** The symmetry as it was declared. */
  readonly declared: IAutoMovieRigSymmetry;

  /** The images of all parts. */
  readonly images: IAutoMovieResolvedRig.ISymmetry;

  /**
   * What becomes of the numbers of a place in the axes of a mirrored frame: one of them
   * changes its sign for a mirror, and none for a turn. Every mirrored frame is written so
   * that this holds in it, whatever the axes of its site are.
   */
  readonly signs: IAutoMovieVector3;

  /** -1 for a mirror, which turns every turn over, and 1 for a turn. */
  readonly hand: 1 | -1;
}
