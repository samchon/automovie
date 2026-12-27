import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/**
 * A named place of a garment that something touches: an edge a hand takes, a
 * face a palm lies on, a pocket a hand goes into.
 *
 * State it on the flat cut. Its place and frame on the worn, moving cloth are
 * the compiler's. A motion names it as it names a site of a prop, by the
 * garment's subject and this id.
 *
 * As on a model, each frame's `+Y` points out of the contact, so an arriving
 * hand travels along `-Y`.
 *
 * @example
 *   The hem of a sleeve, a slash pocket and the chest of a coat.
 *   ```ts
 *   const sites: IAutoMovieGarmentSite[] = [
 *     { type: "ledge", id: "leftCuffEdge", at: { type: "run", piece: "leftSleeve", run: "hem", from: 0.4, to: 0.6 } },
 *     { type: "socket", id: "pocketLeft", depth: 0.18, at: { type: "line", piece: "leftFront", points: ["mouthTop", "mouthEnd"] } },
 *     { type: "surface", id: "chestLeft", at: { type: "line", piece: "leftFront", points: ["a", "b", "c", "d"] } },
 *   ];
 *   ```
 */
export type IAutoMovieGarmentSite =
  | IAutoMovieGarmentSite.ILedge
  | IAutoMovieGarmentSite.ISurface
  | IAutoMovieGarmentSite.ISocket;
export namespace IAutoMovieGarmentSite {
  /**
   * An edge that fingers take, such as a hem, a cuff, a lapel or the front edge
   * of a coat. The frame lies in the middle of it with `+X` along it, `+Y` away
   * from the cloth and `+Z` out of the stated side.
   */
  export interface ILedge extends IBase<"ledge"> {
    readonly at: IRun | ILine | IMark;

    /**
     * Further places of the site in order of closing, each reached when its closure is shut.
     * While any of them is shut, the site and every solid on it lie at the last shut one.
     * Absent: the site stays at `at`.
     */
    readonly stops?: readonly IStop[];
  }

  /**
   * Where a site lies once the named closure is shut. In an ordered list, the site takes
   * the last stop whose closure is shut; when none is shut, it stays at `at`.
   */
  export interface IStop {
    /** Id of one of the garment's closures. */
    readonly closure: string;
    readonly at: IRun | ILine | IMark;
  }

  /**
   * A face that a palm lies on or another object rests against. The frame lies
   * in its centre with `+Y` out of the stated side, and `-Z` toward the piece's
   * `+Y`.
   */
  export interface ISurface extends IBase<"surface"> {
    /** Its outline, counterclockwise in the chart. The last point joins the first. */
    readonly at: ILine;
  }

  /**
   * A mouth that a hand or an object goes into, such as a pocket or the end of
   * a sleeve. The frame lies in the middle of it with `+X` along it and `+Y`
   * out of it. On a mouth stated by a run or a line, `+Z` points out of the
   * stated side.
   */
  export interface ISocket extends IBase<"socket"> {
    readonly at: IRun | ILine | IOpening;

    /**
     * How far something can go in, against `+Y`, in metres and above zero. It
     * may read the figures and the unknowns, and on a mouth stated by a run or a
     * line also the points of that piece.
     */
    readonly depth: IAutoMovieGarmentDeclaration.Coordinate;
  }

  /** A stretch of a run. Its cloth lies on one side of it. */
  export interface IRun {
    readonly type: "run";
    readonly piece: string;
    readonly run: string;

    /**
     * Share of the run's arc length where the stretch starts, before any
     * mirror. Absent: the run's start.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    readonly from?: number;

    /**
     * Share of the run's arc length where the stretch ends, after `from`.
     * Absent: the run's end.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly to?: number;
  }

  /**
   * A line drawn on a piece, before any mirror. The cloth it belongs to lies to
   * its left in the chart, as the cloth of a stitch loop does: the leaf beside a
   * fold, or the bag below a pocket's mouth.
   */
  export interface ILine {
    readonly type: "line";
    readonly piece: string;

    /**
     * Points on the piece. They read the piece's own points, the figures and
     * the unknowns.
     *
     * @minItems 2
     */
    readonly points: readonly IAutoMovieGarmentDeclaration.Point[];
  }

  /**
   * One point of a piece, before any mirror, where something small sits, such as
   * a button or the slider at a tooth. The frame lies at the point, and the
   * cloth it belongs to lies to the left of the way toward the second point.
   */
  export interface IMark {
    readonly type: "mark";
    readonly piece: string;
    readonly point: IAutoMovieGarmentDeclaration.Point;

    /** Another point on the piece. Only its direction from `point` counts. */
    readonly toward: IAutoMovieGarmentDeclaration.Point;
  }

  /**
   * The whole of an opening, such as the end of a sleeve. `+Y` points away from
   * the cloth it ends, and `+X` from its centre toward the start of the first
   * run that bounds it.
   *
   * An opening that is only part of a rim, such as the hem of an open coat, is
   * closed by a straight line between its ends, and its first run is the one at
   * the end that has the cloth to its left. An opening in separate parts has no
   * one frame, so the site is left out and a finding tells it.
   */
  export interface IOpening {
    readonly type: "opening";
    readonly opening: string;
  }

  interface IBase<Type extends string> {
    readonly type: Type;

    /**
     * Unique among the garment's sites.
     *
     * @minLength 1
     */
    readonly id: string;

    /** The garment has the site only under this condition. */
    readonly when?: IAutoMovieGarmentDeclaration.IPresence;

    /**
     * The side of the cloth that faces the hand, such as `inner` on a collar
     * leaf that is turned down. Absent: the piece's outer side.
     */
    readonly side?: "outer" | "inner";
  }
}
