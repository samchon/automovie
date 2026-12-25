import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";
import type { IAutoMovieGarmentSpan } from "./IAutoMovieGarmentSpan";

/**
 * Runs of one piece sewn onto the face of another along a line inside it: the
 * sides and bottom of a patch pocket, or one end of a belt loop. The line's
 * cloth stays whole under the stitches, unlike at a seam, where two edges meet.
 *
 * The runs need no seam and no opening. An overlay whose piece is placed on the other
 * side of the piece below is an error of the worn garment, which is still worn.
 *
 * @example
 *   A patch pocket on the left front, open at its top run.
 *   ```ts
 *   const overlay: IAutoMovieGarmentOverlay = {
 *     id: "pocketLeft",
 *     runs: [
 *       { panel: "pocket", edge: "left", from: 0, to: 1 },
 *       { panel: "pocket", edge: "bottom", from: 0, to: 1 },
 *       { panel: "pocket", edge: "right", from: 0, to: 1 },
 *     ],
 *     onto: { piece: "leftFront", points: ["mouthOuter", "bagOuter", "bagInner", "mouthInner"] },
 *   };
 *   ```
 */
export interface IAutoMovieGarmentOverlay {
  /**
   * Unique among the garment's overlays.
   *
   * @minLength 1
   */
  readonly id: string;

  /** Sew the overlay only under this condition. */
  readonly when?: IAutoMovieGarmentDeclaration.IPresence;

  /**
   * Contiguous runs of the piece that lies on top, in sewing order.
   *
   * @minItems 1
   */
  readonly runs: readonly IAutoMovieGarmentSpan[];

  /** Where they are sewn. */
  readonly onto: IAutoMovieGarmentOverlay.ILine;

  /** The face of the piece below that the overlay lies on. Absent: its outer one. */
  readonly side?: "outer" | "inner";
}
export namespace IAutoMovieGarmentOverlay {
  /**
   * A line on the piece below, from the start of the first run to the end of
   * the last. Any difference in length is distributed uniformly along it, so a
   * longer run stands off the cloth, as a bellows pocket does.
   */
  export interface ILine {
    /** The piece below, not the overlaid one. */
    readonly piece: string;

    /**
     * Points on the piece, before any mirror. They read the piece's own points,
     * the figures and the unknowns.
     *
     * @minItems 2
     */
    readonly points: readonly IAutoMovieGarmentDeclaration.Point[];
  }
}
