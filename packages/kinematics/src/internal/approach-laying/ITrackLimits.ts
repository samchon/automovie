/** What a coordinate may do, infinite where nothing bounds it. */
export interface ITrackLimits {
  /** Its greatest speed, in its unit in a second. */
  readonly speed: number;

  /** The greatest rate of that speed. */
  readonly acceleration: number;

  /** Its least value. */
  readonly least: number;

  /** Its greatest value. */
  readonly most: number;
}
