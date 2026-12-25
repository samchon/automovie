/** A channel's slide of what a joint carries, beyond the joint's turn. */
export interface IHumanSkinSlide {
  /** The channel, which names the target. */
  readonly name: string;

  /** The rest-space shift, metres. */
  readonly shift: readonly number[];
}
