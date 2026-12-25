import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSite,
  IAutoMovieGarmentSolid,
} from "@automovie/interface";

import type { IGarmentPart } from "../garment-pattern/IGarmentPart";

/** What a garment on the shirt's torso and sleeves has besides them. */
export interface IShirtStyle {
  /** The garment's id and readable name. */
  readonly name: string;

  /** Cloths of each cuff, of each facing down the front and of the turned hem. */
  readonly plies: { readonly cuff: number; readonly placket: number; readonly hem: number };

  /** What is sewn to the whole neck. Absent: the neck stays open. */
  readonly neck?: IGarmentPart;

  /** What lies on the torso, such as a patch pocket or a belt. */
  readonly parts?: readonly IGarmentPart[];

  /** Openings that are cut into each front, such as the mouth of a pocket whose bag is a part. */
  readonly openings?: Readonly<
    Record<"left" | "right", readonly IAutoMovieGarmentDeclaration.IOpening[]>
  >;

  /** Both facings are sewn together, so that the front does not open. */
  readonly closed?: true;

  /** Both sleeves and cuffs are omitted, leaving open armholes. */
  readonly sleeveless?: true;

  /**
   * The bottom of the torso is sewn to another part (such as the skirt of a dress) rather
   * than left open as a hem. Bottom runs are named `waist` without an `hem` opening.
   */
  readonly attachedWaist?: true;

  /**
   * The button stands lap, each past the centre front by the width of its facing.
   * Under a `stand` the neckline runs on level over the lap. Under a `lapel` it comes
   * down to the front's edge, where the lapel breaks. Absent: both fronts end at the
   * centre front, as those of a zipper do.
   */
  readonly lapped?: "stand" | "lapel";

  /**
   * The fronts have lapels, so their necklines run straight. `gorge` is how far below the
   * sides of the neck a collar meets them that comes down the fronts, and the run
   * `neck.lapel` begins there. Absent: the necklines are round.
   */
  readonly lapel?: { readonly gorge?: number };

  /** Places that hands touch besides those of `neck` and `parts`. */
  readonly sites: readonly IAutoMovieGarmentSite[];

  /** Solids at these sites, such as buttons. */
  readonly solids?: readonly IAutoMovieGarmentSolid[];

  /** Admitted ranges of its own dimensions, besides those of `neck` and `parts`. */
  readonly limits?: readonly IAutoMovieGarmentLimit[];
}
