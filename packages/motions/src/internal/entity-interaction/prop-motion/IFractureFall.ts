import type { IFracturePlan } from "./IFracturePlan";

/**
 * A prepared fracture released from rest above a level floor.
 */
export interface IFractureFall {
  /** The captured pieces and their pose at the fracture cue. */
  source: IFracturePlan;

  /** The closing film second of the requested span, after the cue. */
  end: number;

  /** Height of the level floor in world metres. */
  floor: number;
}
