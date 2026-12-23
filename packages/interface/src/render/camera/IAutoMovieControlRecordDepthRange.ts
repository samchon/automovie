/** The depth range of a control channel from one frame on. */
export interface IAutoMovieControlRecordDepthRange {
  /**
   * The first output frame drawn with this range. It holds until the next
   * entry's frame.
   *
   * @minimum 0
   * @multipleOf 1
   */
  frame: number;

  /** Camera-space distance in metres that maps to white. */
  nearMetres: number;

  /** Camera-space distance in metres that maps to black. */
  farMetres: number;
}
