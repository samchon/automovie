/** Something that a render holds and gives back at its end. */
export interface IRenderRelease {
  /** Where its failure is reported. */
  readonly path: string;

  /** Give it back. It does nothing when the render never came to hold it. */
  readonly release: () => Promise<void>;
}
