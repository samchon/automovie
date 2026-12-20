/** One matched material pair and the aperture's incident triangle fan. */
export interface IClosurePair {
  readonly id: string;
  readonly left: number;
  readonly right: number;
  readonly mass: number;
  readonly share: number;
  readonly distance: number;
  readonly fan: readonly [number, number][];
}
