import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { Links } from "./Links";

/** A site bound to its link slot and static affordance depth. */
export interface SiteRead {
  depth: number;
  frame(links: Links): IAutoMovieRigidTransform;
}
