import type { IGltfAccessor } from "./IGltfAccessor";
import type { IGltfStream } from "./IGltfStream";
import type { IGltfView } from "./IGltfView";

/** Layout of the output buffer before a destination is allocated. */
export interface IGltfBuffer {
  /** Logical byte count excluding terminal padding. */
  length: number;

  /** The caller's remaining capacity, tightened after reserving other shots. */
  limit: number;

  /** Validated streams in packing order. */
  readonly streams: IGltfStream[];

  /** Public view descriptors. */
  readonly views: IGltfView[];

  /** Public numeric accessors. */
  readonly accessors: IGltfAccessor[];
}
