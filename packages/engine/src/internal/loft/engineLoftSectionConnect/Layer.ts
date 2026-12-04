import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSource } from "@automovie/interface";

/*
 * A kept/transformed layer may retain an explicit endpoint family.
 */
export type Layer = IAutoMovieLoftChain.ILayer & {
  sectionSource?: IAutoMovieLoftSectionSource.IEndpoint;
};
