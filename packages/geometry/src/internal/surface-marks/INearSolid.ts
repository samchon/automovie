import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { ISurfaceLineBody } from "../surface-line/ISurfaceLineBody";
import type { ISpan } from "./ISpan";
import type { IThinWidth } from "./IThinWidth";

/** One solid near a surface at one second. */
export interface INearSolid {
  /** The solid in the axes of its link. */
  readonly body: ISurfaceLineBody;

  /** Where its link stands. */
  readonly place: IAutoMovieRigidTransform;

  /** Number of the second. */
  readonly row: number;

  /** The box around it there. One record serves every later row of the solid while its place stays the same. */
  readonly span: ISpan;

  /** Edge of the surface that shows its outline, metres. */
  readonly size: number;

  /** Its widths that need finer edges there. */
  readonly thin: readonly IThinWidth[];
}
