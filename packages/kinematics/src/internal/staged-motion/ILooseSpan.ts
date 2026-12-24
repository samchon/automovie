import type { IAutoMovieStagedLoose } from "@automovie/interface";

/** One stored block of a loose part with what it takes over from the blocks before it. */
export interface ILooseSpan {
  /** The block. */
  readonly block: IAutoMovieStagedLoose;

  /** Its cells, stated by itself or by the last block before it that does, `null` where those of the rig still hold. */
  readonly cells: Uint32Array | null;
}
