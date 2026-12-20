/** One scalar path coordinate, either metres or joint units. */
export interface IJerkMove {
  readonly from: number;
  readonly to: number;
  /** Positive coordinate units per second. */
  readonly rate: number;
  /** Positive coordinate units per second squared, symmetric. */
  readonly acceleration: number;
  /** Positive coordinate units per second cubed, symmetric. */
  readonly jerk: number;
}
