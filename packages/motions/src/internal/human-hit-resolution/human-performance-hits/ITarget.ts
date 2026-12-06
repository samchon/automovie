import { type IAutoMovieMotionHumanBody, type AutoMovieHumanoidBone, IAutoMovieResolvedBones } from "@automovie/interface";

import { prepareNearestRegion } from "./prepareNearestRegion";
import type { IContactTarget } from "./IContactTarget";

/** A performer that hits can land on, with its region readers. */
export interface ITarget {
  readonly body: IAutoMovieMotionHumanBody;
  readonly owners: readonly AutoMovieHumanoidBone[];
  readonly readRegion: ReturnType<typeof prepareNearestRegion>;
  contact?: IContactTarget;
  regions?: (t: number) => IAutoMovieResolvedBones;
}
