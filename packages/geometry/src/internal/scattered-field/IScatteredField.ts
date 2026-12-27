import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

/** Smooth fields of shifts through places of one set, each dying out within one reach. */
export interface IScatteredField {
  /**
   * Find the field that takes each named place by its shift.
   *
   * @param indices Places that have a shift, counted in the prepared set, each named once.
   * @param shifts The shift of each of them, in the order of `indices`.
   * @returns The field. Without a place it is zero. It fails only where two places are equal, or so near that rounding cannot tell them apart.
   */
  solve(
    indices: readonly number[],
    shifts: readonly AutoMovieVector3Tuple[],
  ): IAutoMovieResult<IScatteredField.ISolved, IAutoMovieGeometryError, null>;
}

export namespace IScatteredField {
  export interface IProps {
    /**
     * Points of one space, each of the same one to five coordinates in the unit of `reach`. Their order in
     * this set is what `indices` count.
     *
     * The kernel is positive definite in up to five dimensions, so a further one could leave the
     * shifts without a field.
     */
    readonly places: readonly (readonly number[])[];
    /**
     * Distance at which a place no longer moves anything.
     *
     * @exclusiveMinimum 0
     */
    readonly reach: number;
  }

  export interface ISolved {
    /** The shift at one point. */
    at(point: readonly number[]): AutoMovieVector3Tuple;
  }
}
