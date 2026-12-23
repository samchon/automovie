/** What every loose part made of points states. */
export interface IAutoMovieRigLooseMatter {
  /** Id among links, sites and loose parts. */
  readonly id: string;

  /**
   * Its points at rest as x, y, z in turn, metres, in the frame of the root
   * link.
   */
  readonly rest: Float64Array;

  /** Points that stay fixed to a link. An empty list lets the part go free. */
  readonly fixed: readonly IAutoMovieRigLooseMatter.IFixed[];

  /** Id of a material of the rig. */
  readonly material: string;

  /**
   * Share of a remaining speed that is lost in a second by its own damping.
   *
   * @minimum 0
   */
  readonly damping: number;

  /**
   * Strain beyond which it keeps part of a new shape. Absent, it always returns
   * to its rest shape.
   *
   * @exclusiveMinimum 0
   */
  readonly yields?: number;

  /**
   * Strain beyond which it parts. Absent, it never parts.
   *
   * @exclusiveMinimum 0
   */
  readonly breaks?: number;
}
export namespace IAutoMovieRigLooseMatter {
  /** Some points and the link that carries them. */
  export interface IFixed {
    /** The link. */
    readonly link: string;

    /** Numbers of the points. */
    readonly points: Uint32Array;
  }
}
