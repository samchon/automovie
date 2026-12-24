/** A step from a place to that of the next pass, as sums over its level parts. */
export interface IMassRepeat {
  /** Factors of x and z of the place before, for x and for z after. */
  readonly turn: readonly [x: readonly [number, number], z: readonly [number, number]];

  /** Metres added to them. */
  readonly shift: readonly [x: number, z: number];
}
