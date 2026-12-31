/** How much of the tolerance the cubics between two samples may already miss of the recording. */
export interface IClipSpent {
  /** Metres at any link or site. */
  readonly distance: number;

  /** Degrees at any link. */
  readonly angle: number;
}
