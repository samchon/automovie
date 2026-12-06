/**
 * The stride a run's stance is planned for.
 */
export interface IRunStancePlanProps {
  /** The stride's length, metres. */
  stride: number;

  /** The stance's share of the stride. */
  share: number;

  /** The share of the stride the contact lands ahead of the pelvis. */
  front: number;

  /** How far the footprint leads the pelvis at mid-stance, metres. */
  lead: number;

  /** The heel's rise at contact, degrees; zero for a heel strike. */
  heels: number;
}
