/** How far the faces of a mesh lie from the joined surface that they draw. */
export interface ILoftFaceBound {
  /**
   * Proved limit. No place on a face that is not `open` lies farther from the surface.
   * It is the tolerance that the caller asked for.
   */
  readonly within: number;
  /**
   * Faces for which the limit is not proved, and a corner of the first. They lie farther
   * off somewhere, or so near the limit that the places read do not decide it.
   */
  readonly open: {
    readonly count: number;
    readonly at: readonly [number, number, number] | null;
  };
  /**
   * Largest distance read at a single place of a face, and that place. This is a measured
   * sample and no limit: places between those read can lie farther off.
   */
  readonly farthest: {
    readonly distance: number;
    readonly at: readonly [number, number, number] | null;
  };
  /**
   * Places on the surface from which every face is farther than the limit, and the first of
   * them. Each is proved to be such a place. They are looked for a `detail` apart on the
   * parts, so none found does not prove that every piece of the surface has a face. With a
   * mirror the places of one side are counted.
   */
  readonly missed: {
    readonly count: number;
    readonly at: readonly [number, number, number] | null;
  };
}
