/** Travel allowed to one probe over one interval. */
export interface IStepLimit {
  /** Seconds between the two stations. */
  duration: number;
  /** Unrounded travel in metres for uniform time scaling. */
  distance: number;
  /** Millimetres after reserving the solver's admission tolerance. */
  limit: number;
}
