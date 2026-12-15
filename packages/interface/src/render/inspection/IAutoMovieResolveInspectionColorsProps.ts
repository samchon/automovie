import type { IAutoMovieMark } from "../../index";
import type { IAutoMovieInspectionColorAssignment } from "./IAutoMovieInspectionColorAssignment";

/**
 * Mark-kind defaults, occupied colors and ordered recoloring rules.
 * `resolveInspectionColors` rejects conflicting label or default-color
 * declarations for one kind. It also rejects a final color that collides with
 * another kind or a reserved use. Later matching recolor entries win; returned
 * styles are fresh mutable records.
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
