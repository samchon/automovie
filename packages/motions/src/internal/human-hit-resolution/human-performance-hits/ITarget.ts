import type { IAutoMovieResolvedBones } from "@automovie/interface";

import type { IContactTarget } from "./IContactTarget";
import type { prepareNearestRegion } from "./prepareNearestRegion";

/** A reached performer's immutable contact and region readers for one solve. */
export interface ITarget {
  readonly readRegion: ReturnType<typeof prepareNearestRegion>;
  readonly contact?: IContactTarget;
  readonly regions?: (t: number) => IAutoMovieResolvedBones;
}
