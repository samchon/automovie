import type {
  IAutoMovieMotionAudit,
  IAutoMovieMotionGeometry,
} from "@automovie/interface";

/** One audited shape as its overlap check reads it. */
export interface IMotionAuditOverlapPiece {
  /** The audited body that owns the shape. */
  readonly owner: Pick<IAutoMovieMotionAudit.IBody, "id" | "overlapTolerance">;

  /** The bone that carries the shape. */
  readonly bone: string;

  /** The shape in its bone's frame. */
  readonly shape: IAutoMovieMotionGeometry["segments"][number]["shapes"][number];

  /** The depth the shape's material may compress, metres. */
  readonly compression: number;
}
