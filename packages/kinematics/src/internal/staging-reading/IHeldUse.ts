/** A frame that something reads where it was at one moment. */
export interface IHeldUse {
  /** Number of that moment. */
  readonly moment: number;

  /** Numbers of the bodies whose movement places the frame. */
  readonly bodies: readonly number[];

  /** Numbers of the bodies of which it only reads the base. */
  readonly bases: readonly number[];
}
