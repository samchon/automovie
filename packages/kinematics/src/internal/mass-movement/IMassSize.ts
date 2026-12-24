/** Lengths and times by which a call is divided, so that every body gives numbers near 1. */
export interface IMassSize {
  /** Greatest distance of the centre from what bears it, metres. */
  readonly length: number;

  /** The time in which weight moves the mass by about that distance, seconds. */
  readonly time: number;
}
