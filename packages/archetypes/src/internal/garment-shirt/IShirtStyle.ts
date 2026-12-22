import type { IAutoMovieGarmentLimit, IAutoMovieGarmentSite } from "@automovie/interface";

import type { IGarmentPart } from "../garment-pattern/IGarmentPart";

/** What a garment on the shirt's torso and sleeves has besides them. */
export interface IShirtStyle {
  /** The garment's id and readable name. */
  readonly name: string;

  /** What is sewn to the whole neck. Absent: the neck stays open. */
  readonly neck?: IGarmentPart;

  /** What lies on the torso, such as a patch pocket or a belt. */
  readonly parts?: readonly IGarmentPart[];

  /** Both facings are sewn together, so that the front does not open. */
  readonly closed?: true;

  /**
   * The button stands lap, each past the centre front by the width of its facing.
   * Under a `stand` the neckline runs on level over the lap. Under a `lapel` it comes
   * down to the front's edge, where the lapel breaks. Absent: both fronts end at the
   * centre front, as those of a zipper do.
   */
  readonly lapped?: "stand" | "lapel";

  /** Places that hands touch besides those of `neck` and `parts`. */
  readonly sites: readonly IAutoMovieGarmentSite[];

  /** Admitted ranges of its own dimensions, besides those of `neck` and `parts`. */
  readonly limits?: readonly IAutoMovieGarmentLimit[];
}
