import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Garments at rest on a neutral skin, which follow that skin in any pose. */
export interface IAutoMovieGarmentStretchFit {
  /** The garments, inner first. */
  readonly layers: readonly IAutoMovieGarmentStretchFit.ILayer[];

  /**
   * Which parts of the wearer's model are the surfaces that `update` reads. Absent for a wearer
   * that is a surface without a rig, which nothing moves.
   */
  readonly wearer?: IAutoMovieGarmentStretchFit.IWearer;

  /**
   * Move every garment with a posed skin and measure what it then covers. Show
   * the garments only in a pose whose report succeeds. The report says nothing
   * about the motion between two poses.
   *
   * @param skin Posed `XYZ` metres, in the vertex order of the neutral skin.
   * @param layers Receives each garment's `XYZ` metres, one buffer per layer.
   *   The report reads them back, so it holds for what is drawn.
   * @param contacts Also measure how the garments lie on each other and on the
   *   skin. It reads the whole skin again, so a drawing leaves it out and only a
   *   check asks for it. By default false.
   * @param obstacles Posed XYZ metres by physical surface id, in the skin
   *   frame and the vertex order used at fitting. Supply every surface even
   *   when the skin stays still. Missing or incomplete positions leave its
   *   clearance unverified and the report unsuccessful. Omit for skin alone.
   */
  readonly update: (
    skin: ArrayLike<number>,
    layers: readonly Float32Array[],
    contacts?: boolean,
    obstacles?: ReadonlyMap<string, ArrayLike<number>>,
  ) => IAutoMovieGarmentStretchFit.IReport;
}
export namespace IAutoMovieGarmentStretchFit {
  /** The wearer as parts of its model. */
  export interface IWearer {
    /** Id of the part whose vertices are the neutral skin, in the same order. */
    readonly skin: string;

    /** Ids of the parts that are the separate surfaces, each named as its surface. */
    readonly obstacles: readonly string[];
  }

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

    /** Non-fatal binding or settling diagnostics preserved without failing admission. */
    readonly warnings?: readonly string[];

    readonly regions: readonly IRegion[];

    /**
     * How each garment lies on what is beneath it, inner pairs first. Absent
     * unless the caller asked for it and a solver could measure it.
     */
    readonly contacts?: readonly IContact[];
  }

  /** How near one garment comes to the skin or to a garment beneath it. */
  export interface IContact {
    /** Id of the garment beneath, or `null` for the skin. */
    readonly inner: string | null;

    /** Id of the garment over it. */
    readonly outer: string;

    /**
     * Least signed gap in metres. Take half of each cloth's local thickness
     * off before choosing the least gap. Zero where they touch, negative
     * as deep as they cross. Extra requested clearance does not change it.
     */
    readonly gap: number;

    /** Where it is, on the garment over it, metres in the posed skin's frame. */
    readonly at: IAutoMovieVector3;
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

    /** The triangle of skin with the largest uncovered part. Absent where none is uncovered. */
    readonly bare?: IBare;
  }

  /** Where skin is uncovered, and how the cloth lies there. */
  export interface IBare {
    /** Middle of the triangle, metres in the posed skin's frame. */
    readonly at: IAutoMovieVector3;

    /**
     * Metres from there to the nearest cloth along the way out of the skin, negative
     * inside of it. Less than the standoff it is too close, more too far. Within the
     * standoff the cloth ends across the triangle. `null` where no cloth lies over it.
     */
    readonly gap: number | null;
  }
}
