/** One stance of a clipped walk. */
export interface IClippedWalkStance {
  /** Name of the leg. */
  readonly leg: string;

  /** Its begin, seconds. */
  readonly start: number;

  /** Its end, seconds. */
  readonly end: number;

  /** Where the foot stood on the ground of the recording, metres. */
  readonly place: { readonly x: number; readonly z: number };

  /** Where the first joint of the leg was along +Z in the middle of this time, metres. */
  readonly above: number;
}
