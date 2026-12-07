import type { Prop } from "../Prop";
import type { ISiteReader } from "./ISiteReader";

/** The frame and site demand grouped by one prop. */
export interface IPropDemand {
  readonly state: Prop;
  readonly siteIds: string[];
  readonly sites: ISiteReader[];
  frame: boolean;
  travel: boolean;
  requestedSites?: readonly number[];
}
