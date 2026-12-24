import type { IStoredRenderCheckpoint } from "./IStoredRenderCheckpoint";

/** What trimming the checkpoints of former inputs did. */
export interface IRenderCheckpointTrim {
  /** The checkpoints whose frames are gone. */
  readonly dropped: readonly IStoredRenderCheckpoint[];

  /** The checkpoints of other inputs that stay. */
  readonly former: readonly IStoredRenderCheckpoint[];
}
