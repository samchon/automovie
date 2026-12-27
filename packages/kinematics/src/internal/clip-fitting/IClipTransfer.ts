import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IClipPose } from "./IClipPose";

/** The rig in the attitudes of the recording. */
export interface IClipTransfer {
  /** The rig at each sample. */
  readonly poses: readonly IClipPose[];

  /** Coordinates that follow the recording, rising. */
  readonly moved: readonly number[];

  /** The attitude that a link should have at each sample, by its number. */
  readonly wanted: ReadonlyMap<number, readonly IAutoMovieQuaternion[]>;

  /** By how much the rig's ranges cut a coordinate at most and at which second, by its number. */
  readonly cut: ReadonlyMap<number, IClipTransfer.ICut>;

  /** Greatest displacement lost by a mapped slide, in recording units. */
  readonly lost: ReadonlyMap<string, number>;
}
export namespace IClipTransfer {
  /** The greatest cut of one coordinate. */
  export interface ICut {
    /** In its unit. */
    readonly most: number;

    /** Second of the recording. */
    readonly at: number;
  }
}
