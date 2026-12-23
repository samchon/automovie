/** A part of a network that shares single moments alone with the rest of it. */
export interface IMomentBlock {
  /** Numbers of its edges. */
  readonly edges: readonly number[];

  /** The set through which it hangs on the blocks before it. */
  readonly root: number;
}
