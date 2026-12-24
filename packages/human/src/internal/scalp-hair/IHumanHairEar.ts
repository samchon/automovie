/** One ear as the comb goes past it, metres from the centre of the head. */
export interface IHumanHairEar {
  /** Points spread over the ear's skin: forward, up and right of each in turn. */
  readonly points: Float64Array;

  /** Middle height of the ear. */
  readonly height: number;

  /** Height of its upper end. */
  readonly top: number;

  /** Its middle, forward. */
  readonly middle: number;
}
