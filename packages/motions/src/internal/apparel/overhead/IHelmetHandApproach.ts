import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";

export interface IHelmetHandApproach {
  keys: readonly IHumanLimbKey[];
  fingers: (
    bone: AutoMovieHumanoidBone,
    closed: readonly [number, number, number],
  ) => readonly AutoMovieCoreMotionKeyCurve.IVectorKey[];
}
