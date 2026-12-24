import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/**
 * What photos can measure on one kind of subject: a person, a horse, a car or
 * a table.
 *
 * All directions are unit vectors of the subject's own frame.
 */
export interface IAutoMovieRecoveryPhotoSubject<Field extends string = string> {
  /**
   * Named camera directions: rotations from the subject's frame to the camera's
   * in row-major order. Camera axes point right, down and forward.
   */
  views: Readonly<Record<string, readonly number[]>>;

  /** Upward direction. */
  up: Readonly<AutoMovieVector3Tuple>;

  /** Landmark on the ground, from which the rows of a surface are measured. */
  base?: string;

  /** Distances between two landmarks. */
  distances: readonly IAutoMovieRecoveryPhotoSubject.IDistance<Field>[];

  /** Sections whose outline widths are measured. */
  sections: readonly IAutoMovieRecoveryPhotoSubject.ISection<Field>[];

  /** Pairs of landmarks of which the first always lies above the second. */
  order?: readonly (readonly [upper: string, lower: string])[];

  /**
   * Measures that may carry the scale from one photo to another, the preferred
   * one first. Ratios of an unscaled photo refer to the first one it shows.
   */
  scales: readonly Field[];

  /** The measure that spans the subject from its lowest to its highest point. */
  height?: Field;
}
export namespace IAutoMovieRecoveryPhotoSubject {
  /** The part of the way between two landmarks that runs along a direction. */
  export interface IDistance<Field extends string = string> {
    /** Name of the measure. */
    field: Field;

    /** Landmark where it begins. */
    from: string;

    /** Landmark where it ends. */
    to: string;

    /** Direction from the one to the other. */
    direction: Readonly<AutoMovieVector3Tuple>;
  }

  /** A plane section of the subject. */
  export interface ISection<Field extends string = string> {
    /** Name of the section, no measure's name. */
    name: string;

    /** Landmark at its height, where one is defined. */
    level?: string;

    /**
     * Surface owners that belong to the section, such as the trunk without the
     * arms. Omit it for the whole outline.
     */
    region?: readonly string[];

    /**
     * How an oblique camera combines the principal widths `a` and `b` of the
     * section: `(|a cos|^n + |b sin|^n)^(1/n)`. 2 is an ellipse and the default,
     * 1 a rectangle. A camera that looks along a principal direction needs no
     * assumption.
     *
     * @minimum 1
     */
    outline?: number;

    /** Principal widths, perpendicular to each other. */
    measures: readonly {
      /** Name of the measure. */
      field: Field;

      /** Direction of the width. */
      direction: Readonly<AutoMovieVector3Tuple>;
    }[];
  }
}
