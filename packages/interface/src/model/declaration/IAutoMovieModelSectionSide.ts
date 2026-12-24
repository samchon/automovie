/**
 * A full side of a plane section with a measured area.
 *
 * An ellipse of full axes `a` and `b` covers `pi * a * b / 4`. A triangle of
 * base `a` and height `b` covers `a * b / 2`. A sail's luff follows from its
 * area and its boom, and a racket's head from its strung area and proportions.
 */
export type IAutoMovieModelSectionSide<Dimension extends string = string> =
  | IAutoMovieModelSectionSide.IKnown<Dimension>
  | IAutoMovieModelSectionSide.IProportion<Dimension>;
export namespace IAutoMovieModelSectionSide {
  /** The side square to a known one, in metres. */
  export interface IKnown<Dimension extends string> extends IBase<Dimension> {
    /** The known positive full side in metres. */
    readonly other: Dimension;
    readonly across?: never;
    readonly along?: never;
    readonly axis?: never;
  }

  /** One side of a section with known proportions, in metres. */
  export interface IProportion<
    Dimension extends string,
  > extends IBase<Dimension> {
    readonly other?: never;

    /** Positive transverse and longitudinal weights in the same unit. */
    readonly across: Dimension;
    readonly along: Dimension;

    /** The full side to report. */
    readonly axis: "across" | "along";
  }

  /** The measured section. */
  export interface IBase<Dimension extends string> {
    readonly type: "section-side";
    readonly section: "ellipse" | "triangle";

    /** Positive area in `m2`. */
    readonly area: Dimension;
  }
}
