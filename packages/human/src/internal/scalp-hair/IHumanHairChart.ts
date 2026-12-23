/** Every direction out of a head on one square of cells around the crown. */
export interface IHumanHairChart {
  /**
   * Cells of an edge.
   *
   * @type uint32
   * @minimum 1
   */
  readonly width: number;

  /** Make an empty value for every cell. */
  readonly field: () => Float32Array;

  /**
   * Cell of a point.
   *
   * @param x Forward, figure metres.
   * @param y Upward.
   * @param z To the right.
   */
  readonly locate: (x: number, y: number, z: number) => number;

  /**
   * Visit the cells under one hair from its root to its tip.
   *
   * @param positions Points hair by hair, figure metres.
   * @param points Points of a hair.
   * @param hair Index of the hair.
   * @param visit Takes the cell, the cover that each metre of the hair's width
   *   gives it, and the index of the point that ends the segment.
   */
  readonly walk: (
    positions: Float64Array,
    points: number,
    hair: number,
    visit: (cell: number, cover: number, point: number) => void,
  ) => void;
}
