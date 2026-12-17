/** Material chart before trimming, station in mm and phase in radians. */
export interface IHumanLoftDomain {
  readonly type: "loft";
  readonly station: readonly [number, number];
  /**
   * Start and end angles in the directed sense given by orientation.
   * An interval may cross phase zero. Endpoints one turn apart denote
   * the full ring. Equal endpoints without a turn are empty.
   */
  readonly phase: readonly [number, number];
  /** Sign relative to the declared chart ordering, independent of body side. */
  readonly orientation: 1 | -1;
}
