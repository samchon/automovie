import type { IAutoMovieRigLooseMatter } from "./IAutoMovieRigLooseMatter";

/** A sheet of triangles. */
export interface IAutoMovieRigLooseSheet extends IAutoMovieRigLooseMatter {
  /** The variant. */
  readonly type: "sheet";

  /** Three point numbers for each triangle. */
  readonly triangles: Uint32Array;

  /**
   * Thickness, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly thickness: number;

  /**
   * Mass, kilograms per square metre.
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;

  /**
   * Resistance to stretching, newtons per metre of width.
   *
   * @exclusiveMinimum 0
   */
  readonly stretch: number;

  /**
   * Resistance to shearing, newtons per metre of width.
   *
   * @minimum 0
   */
  readonly shear: number;

  /**
   * Resistance to bending, newton metres.
   *
   * @minimum 0
   */
  readonly bend: number;

  /**
   * Pressure inside a closed sheet above that outside, pascals. Absent, none.
   */
  readonly pressure?: number;

  /**
   * Direction of the first thread of each triangle at rest, as x, y, z in turn,
   * for cloth that stretches along its threads and shears across them. Absent, it
   * is alike in all directions, and `shear` must fit `stretch` as it does in even
   * matter.
   */
  readonly thread?: Float64Array;

  /**
   * Ids of loose sheets of the rig that lie below this one. Sheets that overlap at
   * the start are refused without it.
   */
  readonly over?: readonly string[];

  /**
   * Push of a stream that meets it squarely, as a multiple of
   * `½ density speed² area`. Absent, a published number counts, and the report
   * names it.
   *
   * @minimum 0
   */
  readonly face?: number;
}
