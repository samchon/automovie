import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/**
 * A line along which a piece rests folded, as pressed or worn into it: the roll
 * line of a lapel, the top of a turned-down collar, a rolled cuff or a lowered
 * hood.
 *
 * State the line on the flat cut. The cloth rests at the angle along the line
 * instead of flat, and the cloth law lays the garment from there. The cloth's own
 * thickness keeps a fold of 180 degrees slightly open. The line can cross a dart
 * but not end in a dart's mouth. On a sewn run it folds the garment at that seam,
 * as a collar's leaf folds where it is sewn to its stand. An open edge has no
 * cloth beyond it and cannot fold.
 *
 * @example
 *   A collar's leaf that is turned down over its stand.
 *   ```ts
 *   const fold: IAutoMovieGarmentFold = {
 *     id: "collarRoll", piece: "collar", points: ["rollLeft", "rollRight"], degrees: 180,
 *   };
 *   ```
 */
export interface IAutoMovieGarmentFold {
  /**
   * Unique among the garment's folds.
   *
   * @minLength 1
   */
  readonly id: string;

  /** The garment has the fold only under this condition. */
  readonly when?: IAutoMovieGarmentDeclaration.IPresence;

  /** The folded piece. */
  readonly piece: string;

  /**
   * The line on the piece, before any mirror. The points read the piece's own
   * points, the figures and the unknowns. A line that follows the outline names its
   * runs instead, each next one starting where the last ends.
   *
   * @minItems 2
   */
  readonly points: readonly IAutoMovieGarmentDeclaration.Point[] | IAutoMovieGarmentFold.IRuns;

  /**
   * How far the cloth rests turned out of its plane at the line, from -180 to
   * 180 and never zero. A positive angle turns the outer faces toward each
   * other, and 180 lays one on the other. A negative one turns the inner faces
   * together.
   */
  readonly degrees: IAutoMovieGarmentDeclaration.Coordinate;
}

export namespace IAutoMovieGarmentFold {
  /** A stretch of the piece's own outline, or of the rim of one opening inside it. */
  export interface IRuns {
    /** @minItems 1 */
    readonly runs: readonly string[];
  }
}
