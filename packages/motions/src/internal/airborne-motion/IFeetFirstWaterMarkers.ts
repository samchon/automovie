import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { FeetFirstFootSocket } from "./FeetFirstFootSocket";

export interface IFeetFirstWaterMarkers {
  bones: readonly AutoMovieHumanoidBone[];
  lever: number;
  height(shown: IAutoMovieResolvedBones): number;
  socket(
    shown: IAutoMovieResolvedBones,
    name: FeetFirstFootSocket,
  ): IAutoMovieVector3;
}
