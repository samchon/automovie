import {
  IAutoMovieBeatEndFootPlant,
  IAutoMovieMountBinding,
  IAutoMoviePose,
  IAutoMovieSceneNode,
} from "@automovie/interface";
import type { IActorStatePropsMotion } from "./IActorStatePropsMotion";
import type { IWorldOverride } from "./IWorldOverride";

export interface IActorStateProps {
  node: IAutoMovieSceneNode;
  motion: IActorStatePropsMotion | null;
  localTime: number;
  pose: IAutoMoviePose | null;
  mount: IAutoMovieMountBinding | null;
  plants: readonly IAutoMovieBeatEndFootPlant[] | undefined;
  world: IWorldOverride | null;
}
