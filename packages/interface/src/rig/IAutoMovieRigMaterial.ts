import type { AutoMovieAcousticMaterial } from "../material/AutoMovieAcousticMaterial";

/**
 * How a surface of a rig answers a touch.
 *
 * A member that is absent is unknown, unless it says what its absence means. What
 * needs it for a pair takes that of the other side. Where neither states it, a number
 * is assumed. A warning names what was taken.
 */
export interface IAutoMovieRigMaterial {
  /**
   * Id among the materials of the rig. The same id in two rigs means the same
   * matter.
   */
  readonly id: string;

  /**
   * Coefficient of friction of a touch that holds. A pair without a row in `pairs`
   * has the mean of both. It may exceed 1, as between rubber and stone.
   *
   * @minimum 0
   */
  readonly friction?: number;

  /**
   * Coefficient of friction of a touch that slides. A pair without a row in `pairs`
   * has the mean of both, where a side without this number gives its `friction`.
   * Absent on both sides, `friction` counts for both cases.
   *
   * @minimum 0
   */
  readonly sliding?: number;

  /**
   * Share of the closing speed with which it parts again. A pair without a row in
   * `pairs` has the mean of both.
   *
   * Where one of the two gives way, a `restitution` in the row of the pair counts
   * first, then `damping`, and this one last. Where none of them is stated, the
   * meeting takes an assumed share, and a warning names it.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly restitution?: number;

  /**
   * Metres by which it gives way for each newton. 0 is rigid.
   *
   * @minimum 0
   */
  readonly compliance?: number;

  /**
   * Depth by which it can give way at most, metres. Required with a
   * `compliance` above 0.
   *
   * @exclusiveMinimum 0
   */
  readonly maximumCompression?: number;

  /**
   * How it gives way as a test measured it, for matter whose depth does not grow
   * evenly with the load, such as foam or a filling. It stands in place of
   * `compliance` and `maximumCompression`, and the three are never stated
   * together.
   */
  readonly pressed?: IAutoMovieRigMaterial.IPressed;

  /**
   * Seconds in which a compression runs out.
   *
   * It decides how a body parts from matter that gives way, before the
   * `restitution` of the materials and after that in the row of the pair.
   *
   * @minimum 0
   */
  readonly damping?: number;

  /**
   * Metres by which the force that bears a rolling body lies ahead of its touch.
   * It slows the rolling. Absent, a body rolls on without loss.
   *
   * @minimum 0
   */
  readonly rolling?: number;

  /** How it sounds when it is struck. Absent, it is unknown. */
  readonly acoustic?: AutoMovieAcousticMaterial;

  /**
   * How rough it sounds when something slides over it: the power `b` of the
   * frequency to which the power spectrum of that sound is proportional, fitted to
   * the recording of a scrape. -2 is dull and smooth, -1 is rougher, 0 is white
   * noise. Two surfaces have the mean of both. Absent, it is unknown, and sliding
   * makes no sound.
   *
   * The roughness of a picture is another quantity and says nothing of it.
   *
   * @maximum 0
   */
  readonly scraping?: number;

  /** Measured answers against another matter. They count before the mean. */
  readonly pairs?: readonly IAutoMovieRigMaterial.IPair[];
}
export namespace IAutoMovieRigMaterial {
  /**
   * The rows of an indentation test: a flat face pressed into the matter, and how
   * deep it stands under each force.
   *
   * The force runs straight from nothing at the unpressed surface to the first
   * row and from row to row. Beyond the last one it goes on as steeply as before
   * it, and at `greatest` the matter is rigid. A touch of another area carries
   * the same force for each square metre at the same depth.
   */
  export interface IPressed {
    /**
     * Area of the face that was pressed in, square metres.
     *
     * @exclusiveMinimum 0
     */
    readonly area: number;

    /**
     * The measured rows, each deeper than the one before it.
     *
     * @minItems 1
     */
    readonly rows: readonly IAutoMovieRigMaterial.IPressedRow[];

    /**
     * Depth that no force passes, metres. At least that of the last row.
     *
     * @exclusiveMinimum 0
     */
    readonly greatest: number;

    /**
     * Share of the greatest depth that stays after the load has gone, such as a print in
     * sand. On the way back the force falls evenly to 0 at the depth that stays. Absent,
     * all of it comes back.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly keeps?: number;
  }

  /** One measured force and its depth. */
  export interface IPressedRow {
    /**
     * Newtons on the whole face. Never less than in the row before.
     *
     * @exclusiveMinimum 0
     */
    readonly force: number;

    /**
     * Metres below the unpressed surface.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;
  }

  /**
   * The answer of one pair. One side states it. Where both state different numbers,
   * that of the side named first in the pair counts, and a finding names both.
   */
  export interface IPair {
    /** Id of the other material, in this rig or in another one. */
    readonly with: string;

    /**
     * Coefficient of friction of a touch that holds.
     *
     * @minimum 0
     */
    readonly friction?: number;

    /**
     * Coefficient of friction of a touch that slides. Absent, the `friction` of this row
     * counts for both cases. In a row without either, the numbers of the materials do.
     *
     * @minimum 0
     */
    readonly sliding?: number;

    /**
     * Share of the closing speed with which they part.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly restitution?: number;
  }
}
