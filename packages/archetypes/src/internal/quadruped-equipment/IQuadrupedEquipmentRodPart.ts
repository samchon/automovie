import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An admitted cylindrical bar, kept outside the builder until the plan fits.
 */
export interface IQuadrupedEquipmentRodPart {
  /** Discriminant of a bar. */
  kind: "rod";

  /** The part's id. */
  id: string;

  /** The bar's radius, metres. */
  radius: number;

  /** One end's centre, model metres. */
  from: IAutoMovieVector3;

  /** The other end's centre, model metres. */
  to: IAutoMovieVector3;

  /** Display color. */
  color: string;
}
