/** Colour of one kind of mark over the skin it lies on. */
export interface IHumanSkinMarkTint {
  /** Linear RGB that a full mark multiplies the ordinary skin by. */
  readonly ratio: readonly [number, number, number];

  /** The ratio where skin of other pigments lies, or null where one ratio holds. */
  readonly local: {
    /** One per triangle whose ratio departs from the ordinary one. */
    readonly triangles: Uint8Array;

    /**
     * Write the ratio at one place, three channels.
     *
     * @param weights Barycentric weights. A gutter texel's may be negative.
     */
    read(
      triangle: number,
      weights: readonly [number, number, number],
      out: [number, number, number],
    ): void;
  } | null;
}
