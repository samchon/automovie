import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionSource } from "../../../geometry/loft/IAutoMovieLoftSectionSource";


/** A layer that may retain an explicit endpoint family. */
export type Layer = IAutoMovieLoftChain.ILayer & {
  sectionSource?: IAutoMovieLoftSectionSource.IEndpoint;
};
