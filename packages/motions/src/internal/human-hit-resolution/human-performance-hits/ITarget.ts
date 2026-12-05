import { type IAutoMovieMotionHumanBody, type AutoMovieHumanoidBone, IAutoMovieResolvedBones } from "@automovie/interface";

import { prepareNearestRegion } from "./prepareNearestRegion";
import type { IContactTarget as IHumanPerformanceHitsContactTarget } from "./IContactTarget";

export interface ITarget {
  readonly body: IAutoMovieMotionHumanBody;
  readonly owners: readonly AutoMovieHumanoidBone[];
  readonly readRegion: ReturnType<typeof prepareNearestRegion>;
  contact?: IHumanPerformanceHitsContactTarget;
  regions?: (t: number) => IAutoMovieResolvedBones;
}
