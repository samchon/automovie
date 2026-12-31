/** How far a force and a moment about a fixed point can be over a span from what they are in the middle. */
export interface IWrenchSpread {
  /** Newtons. */
  readonly force: number;

  /** Newton metres. */
  readonly moment: number;
}
