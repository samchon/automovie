/** How closely a line has to follow the points of a mesh, and how far the mesh may give way to it. */
export interface ISheetSnap {
  /** Metres within which a point inside a piece lies on a line. */
  readonly inner: number;

  /** Metres within which a point or an edge on the rim of a piece lies on a line. */
  readonly rim: number;

  /** Metres beyond which a moved point may not stretch an edge. */
  readonly longest: number;

  /** Metres by which rounding can put a place beside a straight rim. */
  readonly rounding: number;
}
