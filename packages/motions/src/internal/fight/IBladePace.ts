/** The speed, the seconds and the travel past the contact of a stroke. */
export interface IBladePace {
  /** Metres per second at the contact. */
  readonly speed: number;
  readonly delivery: number;

  /** Metres past the contact and the seconds they take. */
  readonly follow: number;
  readonly followSeconds: number;
  readonly recovery: number;
}
