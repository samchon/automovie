/** One cross-section of an open hull, stated on the left and mirrored. */
export interface IHullSection {
  /** The section's place along the hull, metres, the bow `+Z`. */
  z: number;

  /** The rim, the chine and the bottom's corner, each `[out, up]`, metres. */
  outer: IHullSection.Corners;

  /** The same corners on the wall's inner face. */
  inner: IHullSection.Corners;
}
export namespace IHullSection {
  /** A rim, a chine and a bottom corner. */
  export type Corners = readonly [Corner, Corner, Corner];

  /** Out from the centre plane and up, metres. */
  export type Corner = readonly [number, number];
}
