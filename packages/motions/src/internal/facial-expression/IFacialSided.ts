/**
 * The channels of a face that differs between its two sides, by their names
 * without the side.
 */
export interface IFacialSided {
  /** Weights on the leading side, such as `mouthSmile`. */
  readonly leading: Readonly<Record<string, number>>;

  /** Weights on the other side. */
  readonly following: Readonly<Record<string, number>>;

  /** Weights of channels that have no side, such as `mouthClose`. */
  readonly central: Readonly<Record<string, number>>;
}
