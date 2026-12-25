import type { IGltfAsset } from "./IGltfAsset";

/** One prepared shot on the clock of the file that holds all of them. */
export interface IGltfJoinedShot {
  /** The shot as a document of its own, with its animation from second zero. */
  readonly asset: IGltfAsset;

  /** Name of the node above its roots. */
  readonly name: string;

  /** Second of the file at which its animation begins. */
  readonly lead: number;

  /** Seconds of the file in which it is shown, null for never. */
  readonly shown: readonly [first: number, end: number] | null;
}
