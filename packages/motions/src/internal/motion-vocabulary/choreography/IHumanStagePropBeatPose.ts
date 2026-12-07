import type { IHumanStagePropBeatVector } from "./IHumanStagePropBeatVector";

/**
 * The silhouette at one time along the beat, in actor-local coordinates.
 */
export interface IHumanStagePropBeatPose {
  /**
   * The grip relative to the holding shoulder, in arm lengths.
   */
  grip: IHumanStagePropBeatVector;
  /**
   * Model mark direction in the actor's frame.
   */
  axis: IHumanStagePropBeatVector;
  /**
   * Roll reference in the actor's frame.
   */
  roll: IHumanStagePropBeatVector;
}
