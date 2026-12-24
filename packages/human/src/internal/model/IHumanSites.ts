import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelProducts,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPlacedSite } from "./IHumanPlacedSite";

/** Sites of one body, measured once. */
export interface IHumanSites {
  readonly sites: readonly IAutoMovieModelProducts.IHumanoidSite[];

  /** Place them on world-space bones in request order. Each missing carrier is an error, and then no site is placed. */
  read(
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieResult<readonly IHumanPlacedSite[], IAutoMovieCompilerFinding, null>;
}
