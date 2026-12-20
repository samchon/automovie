import type { IAutoMovieColor } from "../color/IAutoMovieColor";

/** Garments at rest on a neutral skin, which follow that skin in any pose. */
export interface IAutoMovieGarmentStretchFit {
  /** The garments, inner first. */
  readonly layers: readonly IAutoMovieGarmentStretchFit.ILayer[];

  /**
   * Move every garment with a posed skin and measure what it then covers. Show
   * the garments only in a pose whose report succeeds. The report says nothing
   * about the motion between two poses.
   *
   * @param skin Posed `XYZ` metres, in the vertex order of the neutral skin.
   * @param layers Receives each garment's `XYZ` metres, one buffer per layer.
   *   The report reads them back, so it holds for what is drawn.
   */
  readonly update: (
    skin: ArrayLike<number>,
    layers: readonly Float32Array[],
  ) => IAutoMovieGarmentStretchFit.IReport;
}
export namespace IAutoMovieGarmentStretchFit {
  /** One garment on the neutral skin. */
  export interface ILayer {
    readonly name: string;

    /** Linear colour. */
    readonly color: IAutoMovieColor;

    /** `XYZ` metres per vertex. */
    readonly positions: Float64Array;

    /** Outward triangles. */
    readonly indices: readonly number[];
  }

  /** What the set covers in one pose. */
  export interface IReport {
    /** Every region is covered throughout. */
    readonly success: boolean;

    /** Physical or binding failures, independent of the covered area. */
    readonly findings?: readonly string[];

    readonly regions: readonly IRegion[];
  }

  /** How far one region is covered, in square metres of its skin. */
  export interface IRegion {
    readonly name: string;

    /** Covered throughout, with nothing unresolved. */
    readonly success: boolean;

    /** Skin to cover. */
    readonly required: number;

    /** Skin with no cloth within the standoff. */
    readonly uncovered: number;

    /** Skin on which the measurement did not finish. */
    readonly unresolved: number;

    /** Why the areas could not be measured, which are then zero, or `null`. */
    readonly reason: string | null;
  }
}
