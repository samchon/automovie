/** One carried vertex tested against another part. All lengths use sketch units. */
export interface ILoftAddedJoin {
  /** Same vertex number in the original and carried meshes. */
  readonly vertex: number;
  /** Indices into the ordered parts of the net, before sorting the pair. */
  readonly owner: number;
  readonly other: number;
  /** Nearest triangle in the other part's own solid. */
  readonly triangle: number;
  /** Longest edge from this vertex and longest edge including opposite edges. */
  readonly radius: number;
  readonly span: number;
  /** Join width, allowance for the gap between skins and rise over the triangles. */
  readonly width: number;
  readonly gap: number;
  readonly rise: number;
  /** Open search radius including the three allowances, and distance to the triangle. */
  readonly reach: number;
  readonly distance: number;
  /**
   * For a reported pair, the face that comes within the three allowances of the other part. It has its offset in the
   * indices, a place on it in the cutting frame, the triangle nearest to that place and the distance between them.
   */
  readonly face?: {
    readonly offset: number;
    readonly at: readonly [number, number, number];
    readonly triangle: number;
    readonly distance: number;
  };
  /** The vertex knew this part, and the pair had a crossing anywhere, respectively. */
  readonly near: boolean;
  readonly joined: boolean;
  readonly unchanged: boolean;
  /** Lower bound on the original distance outside the saved neighbourhood for unchanged inputs. */
  readonly originalReach: number | null;
  /** Measured with the original vertex and its original edges when cut positions were supplied on an unchanged input. */
  readonly original?: {
    readonly triangle: number;
    readonly distance: number;
    readonly radius: number;
    readonly reach: number;
  };
}
