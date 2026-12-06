import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An admitted box, kept outside the builder until the plan fits.
 */
export interface IQuadrupedEquipmentBoxPart {
  /** Discriminant of a box. */
  kind: "box";

  /** The part's id. */
  id: string;

  /** The box's full size, metres. */
  size: IAutoMovieVector3;

  /** Its centre, model metres. */
  at: IAutoMovieVector3;

  /** Display color. */
  color: string;
}
