import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionSource,
} from "@automovie/interface";

/** A layer that may retain an explicit endpoint family. */
export type Layer = IAutoMovieLoftChain.ILayer & {
  sectionSource?: IAutoMovieLoftSectionSource.IEndpoint;
};
