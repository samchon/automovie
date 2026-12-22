/** A jaw at rest and under each ARKit jaw channel at weight 1. */
export interface IHumanJawLaw {
  /** The lower central incisors' edge from the eyes' midpoint, `[x, y]` mm. */
  incisor: readonly [number, number];

  /**
   * The centre an opening turns about, from the eyes' midpoint, `[x, y]` mm in
   * the midsagittal plane.
   */
  pivot: readonly [number, number];

  /** Each channel's motion of the mandible at weight 1. */
  channels: readonly {
    /** The ARKit channel. */
    channel: "jawOpen" | "jawLeft" | "jawRight" | "jawForward";
    /** Unit rotation axis, AutoMovie frame. */
    axis: readonly [number, number, number];
    /** Rotation about `axis`, degrees. */
    degrees: number;
    /** Slide of the pivot, mm; an opening has none. */
    slide: readonly [number, number, number];
  }[];
}
