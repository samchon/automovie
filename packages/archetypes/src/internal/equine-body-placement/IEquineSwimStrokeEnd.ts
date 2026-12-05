import type { IEquineSwimStrokeJoint } from "./IEquineSwimStrokeJoint";

/**
 * One end's four channels, proximal to distal.
 *
 * Fore: `swing` the humerus slope, then the elbow's dorsal, the carpus's
 * palmar and the fetlock's palmar angles. Hind: `swing` the femur slope, then
 * the stifle's caudal, the tarsus's dorsal and the fetlock's plantar angles.
 * A slope is degrees from straight down toward the front, the convention of
 * `createHorse.STANCE`; its `flexion` is the retracted slope and its
 * `extension` the protracted one.
 */
export interface IEquineSwimStrokeEnd {
  /**
   * Upper bone slope, authored.
   */
  swing: IEquineSwimStrokeJoint;

  /**
   * Elbow or stifle.
   */
  upper: IEquineSwimStrokeJoint;

  /**
   * Carpus or tarsus.
   */
  middle: IEquineSwimStrokeJoint;

  /**
   * Fetlock.
   */
  lower: IEquineSwimStrokeJoint;
}
