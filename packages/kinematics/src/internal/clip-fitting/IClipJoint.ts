import type { IAutoMovieQuaternion } from "@automovie/interface";

/** From which links of the recording one link of the rig takes its attitude. */
export interface IClipJoint {
  /** Number of the link of the rig. */
  readonly link: number;

  /** Numbers of two links of the recording, -1 for its world, which never turns. */
  readonly sources: readonly [above: number, below: number];

  /** Share of the way from the turn of the first one to that of the second one. */
  readonly share: number;

  /** Its attitude in the compared pose, after the turn that brings both directions together. */
  readonly rest: IAutoMovieQuaternion;
}
