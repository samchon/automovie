/** Ordered material boundaries on a line through the section curves. */
export interface ILoftProjection {
  /** Unrounded intervals, before the field applies the authored join widths. */
  readonly boundaries: readonly ILoftProjection.IBoundary[];
  /** A singular or unbalanced section needs the full field for branch selection. */
  readonly ambiguous: boolean;
}

export namespace ILoftProjection {
  export interface IBoundary {
    /** Parameter on origin + t axis, in drawing units for a unit direction. */
    readonly t: number;
    readonly part: string;
    /** True from material into air, including the near wall of a cavity. */
    readonly exit: boolean;
    /** An odd number of subtractions reverses this part's orientation. */
    readonly cut: boolean;
  }
}
