/** A flat patch in the site's XZ plane. */
export interface IAutoMovieRigSurfacePatch {
  /** The variant. */
  readonly type: "patch";

  /**
   * Its outline, metres, without crossing itself.
   *
   * @minItems 3
   */
  readonly outline: readonly IAutoMovieRigSurfacePatch.ICorner[];
}
export namespace IAutoMovieRigSurfacePatch {
  /** One corner of the outline. */
  export interface ICorner {
    /** Along the site's `+X`, metres. */
    readonly x: number;

    /** Along the site's `+Z`, metres. */
    readonly z: number;
  }
}
