/** Where the knuckles and the base of the thumb stand, per distance from the wrist to knuckle III. */
export interface IHumanHandKnuckles {
  /** Each knuckle palmar of knuckle III, index to little: the arch across the palm. */
  readonly arch: readonly number[];

  /** The thumb's carpometacarpal joint from the knuckle of the index finger along, across and through the palm. */
  readonly thumb: readonly [along: number, across: number, palmar: number];
}
