/** What every loose part made of points states. */
export interface IAutoMovieRigLooseMatter {
  /** Id among links, sites and loose parts. */
  readonly id: string;

  /**
   * Its points where nothing strains it, as x, y, z in turn, metres, in the frame of
   * the root link. For a sheet that states `flat` they are only where it begins.
   */
  readonly rest: Float64Array;

  /** Points that stay fixed to a link. An empty list lets the part go free. */
  readonly fixed: readonly IAutoMovieRigLooseMatter.IFixed[];

  /** Id of a material of the rig. */
  readonly material: string;

  /**
   * Share of a remaining speed that is lost in a second by its own damping.
   * Absent, it is unknown.
   *
   * @minimum 0
   */
  readonly damping?: number;

  /**
   * Seconds by which its stress runs ahead of its strain, as in a Kelvin-Voigt
   * solid: a strain `e` that changes at the rate `e'` is answered like
   * `e + retardation · e'` at rest. It slows a change of shape in proportion to
   * the stiffness, while `damping` takes a share of every speed. Both count.
   * Absent, none.
   *
   * @minimum 0
   */
  readonly retardation?: number;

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

    /**
     * Where the link holds the points, as x, y, z in turn, metres, in the frame of the
     * link. Absent, it holds them where `rest` puts them while every coordinate of the rig
     * is at rest.
     */
    readonly at?: Float64Array;
  }
}
