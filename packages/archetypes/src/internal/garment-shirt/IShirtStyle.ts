import type { IAutoMovieGarmentLimit, IAutoMovieGarmentSite } from "@automovie/interface";

import type { IGarmentPart } from "../garment-pattern/IGarmentPart";

/** What a garment on the shirt's torso and sleeves has besides them. */
export interface IShirtStyle {
  /** The garment's id and readable name. */
  readonly name: string;

  /** What is sewn to the whole neck. Absent: the neck stays open. */
  readonly neck?: IGarmentPart;

  /** Both facings are sewn together, so that the front does not open. */
  readonly closed?: true;

  /** Places that hands touch besides those of `neck`. */
  readonly sites: readonly IAutoMovieGarmentSite[];

  /** Admitted ranges of its own dimensions, besides those of `neck`. */
  readonly limits?: readonly IAutoMovieGarmentLimit[];
}
