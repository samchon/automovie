import type { IRegionPlace } from "./IRegionPlace";

/** One exact point of the plane with a key that equal points share. */
export interface IRegionPoint extends IRegionPlace {
  key: string;
}
