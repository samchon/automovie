import type {
  IAutoMovieModel,
  IAutoMovieSceneNode,
} from "@automovie/interface";

export interface IStagedRoundLookup {
  node(id: string): IAutoMovieSceneNode | undefined;
  model(id: string | undefined): IAutoMovieModel | undefined;
  mounted(id: string): boolean;
}
