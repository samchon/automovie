import {
  IAutoMovieBeatEndFootPlant,
  IAutoMovieMountBinding,
  IAutoMoviePose,
  IAutoMovieSceneNode,
} from "@automovie/interface";

import type { IIdentifiedClip } from "./IIdentifiedClip";
import type { IWorldOverride } from "./IWorldOverride";

export interface IActorStateProps {
  node: IAutoMovieSceneNode;
  motion: IIdentifiedClip | null;
  localTime: number;
  pose: IAutoMoviePose | null;
  mount: IAutoMovieMountBinding | null;
  plants: readonly IAutoMovieBeatEndFootPlant[] | undefined;
  world: IWorldOverride | null;
}
