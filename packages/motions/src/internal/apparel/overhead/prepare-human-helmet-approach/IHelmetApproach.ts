import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanDefault,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHelmetHandApproach } from "../IHelmetHandApproach";

export interface IHelmetApproach {
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
  hand: (
    side: AutoMovieHumanSide,
    site: IAutoMovieAffordance,
    wrist: IAutoMovieRigidTransform,
  ) => IHelmetHandApproach;
}
