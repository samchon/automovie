import type { IAutoMovieMark } from "../../index";
import type { IAutoMovieInspectionColorAssignment } from "./IAutoMovieInspectionColorAssignment";

/**
 * Mark-kind defaults, occupied colors and ordered recoloring rules.
 * Where marks of one kind disagree on the label or the default color, the first
 * one holds and its legend text lists the others. A kind whose final color is
 * that of another kind or of a reserved use keeps it, and its legend text names
 * whose it shares. Later matching recolor entries win; returned styles are fresh
 * mutable records.
 */
export interface IAutoMovieResolveInspectionColorsProps {
  /** Every mark drawn in the picture. */
  marks: readonly IAutoMovieMark[];

  /**
   * Colours the picture uses for something other than a kind, each with what
   * uses it.
   */
  reserved: readonly IAutoMovieResolveInspectionColorsProps.IReservedColor[];

  /** Colours the request gives kinds for this picture, later entries winning. */
  recolor: readonly IAutoMovieInspectionColorAssignment[];
}

/** Reserved colours of an inspection colour resolution. */
export namespace IAutoMovieResolveInspectionColorsProps {
  /** A picture colour used for something other than a mark kind. */
  export interface IReservedColor {
    /** Human-readable identity owning this reserved picture color. */
    use: string;
    /**
     * Packed sRGB RGB integer assigned to the reservation or matching mark
     * kind.
     */
    color: number;
  }
}
