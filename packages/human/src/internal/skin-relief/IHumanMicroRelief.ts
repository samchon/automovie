/** Fine furrows and pits of skin at one point of a rest surface. */
export interface IHumanMicroRelief {
  /** The whole tile as a normal image that repeats without a seam. */
  readonly tile: {
    /** Edge of the image, pixels. */
    readonly size: number;

    /** Edge of the image on the skin, metres. */
    readonly edge: number;

    /**
     * Draw the RGB bytes in row order, green along rising rows.
     *
     * @param depth Depth of a full furrow, metres.
     */
    draw(depth: number): Uint8Array;
  };

  /** Height at a rest point in depths of a full furrow, given the unit normal there. */
  height(point: readonly number[], normal: readonly number[]): number;

  /** Share of the light that its hollows take there, less the mean of the skin. */
  cavity(point: readonly number[], normal: readonly number[]): number;
}
