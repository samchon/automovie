/** Which segment of a loop holds a station: the last one starting at or before it. */
export interface IConveyorSegmentLookup {
  /** Search for a station's segment index. */
  find: (station: number) => number;

  /**
   * Walk on to a station's segment index from an earlier answer.
   *
   * @param from A segment index that starts at or before the station.
   */
  advance: (from: number, station: number) => number;
}
