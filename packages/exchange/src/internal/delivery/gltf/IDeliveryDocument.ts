import type { IGltfClipTargets } from "./IGltfClipTargets";

/** Destination identities recorded before any animation stream is packed. */
export interface IDeliveryDocument {
  readonly entryId: string;
  readonly accessors: number;
  readonly views: number;
  readonly clips: readonly IGltfClipTargets[];
}
