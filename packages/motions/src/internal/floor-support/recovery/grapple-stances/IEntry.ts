/**
 * Visible character of one actor's entry, by pelvis and trunk angles in
 * degrees.
 */
export interface IEntry {
  /**
   * Pelvis turn toward the actor's lead side.
   */
  turn: number;
  /**
   * Trunk forward inclination at the entry.
   */
  pitch: number;
  /**
   * Trunk tilt toward the actor's lead side.
   */
  roll: number;
  /**
   * Trunk twist relative to the pelvis.
   */
  twist: number;
  /**
   * Hip and knee flexion of the entry.
   */
  depth: number;
  /**
   * Additional outward arm angle for free hands during the staged pose.
   */
  armSpread?: number;
}
