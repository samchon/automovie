import type { IHumanRings } from "./IHumanRings";

/** Contact policy for the displayed polygon parts, independent of their pose. */
export interface IHumanPolygonContacts extends Pick<IHumanRings, "give"> {
  /** Each excluded unordered pair of distinct part identifiers occurs once. */
  readonly exclusions: readonly (readonly [string, string])[];
}
