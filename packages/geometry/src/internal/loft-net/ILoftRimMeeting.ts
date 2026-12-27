import type { ILoftPlace } from "./ILoftPlace";

/** Where the skins meet on a line along a part, with the place on it and on the other part. */
export interface ILoftRimMeeting {
  readonly at: readonly [number, number, number];
  readonly places: readonly [ILoftPlace, ILoftPlace];
}
