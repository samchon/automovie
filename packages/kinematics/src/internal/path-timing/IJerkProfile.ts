/** Symmetric rest-to-rest double S. All intervals are in local seconds. */
export interface IJerkProfile {
  readonly from: number;
  readonly to: number;
  readonly duration: number;
  /** Length of each of four jerk ramps. */
  readonly ramp: number;
  /** Length of each of two constant-acceleration spans. */
  readonly plateau: number;
  /** Length of the central constant-speed span. */
  readonly cruise: number;
  /** Signed peak speed and acceleration during the first half. */
  readonly speed: number;
  readonly acceleration: number;
  readonly jerk: number;
}
