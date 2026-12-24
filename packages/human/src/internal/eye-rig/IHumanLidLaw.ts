/**
 * How the lids move by the lid channels and with the eye, for either side. A
 * share holds for a head and an eyeball of any size, so nothing here is a length
 * or an angle.
 */
export interface IHumanLidLaw {
  /**
   * Way of each lid at a full channel, as shares of this person's own opening
   * over the pupil. A positive share goes toward the other lid. A channel is one
   * row, and its keys follow from its shares.
   */
  channels: Readonly<Record<
    "eyeBlink" | "eyeWide" | "eyeSquint" | "cheekSquint", IHumanLidLaw.IShares
  >>;

  /** Shares of the eye's vertical turn that the lids take. */
  follow: IHumanLidLaw.IShares;
}
export namespace IHumanLidLaw {
  /** One number for each lid. */
  export interface IShares {
    readonly upper: number;
    readonly lower: number;
  }
}
