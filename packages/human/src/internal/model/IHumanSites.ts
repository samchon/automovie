import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPlacedSite } from "./IHumanPlacedSite";

/** Sites of one body, measured once. */
export interface IHumanSites {
  readonly sites: readonly IAutoMovieModelProducts.ISite[];

  /**
   * Place them on the links of a posed rig, in the order in which they were asked for.
   *
   * @param frameOf Place of a link in the world by its id, `undefined` for one that the rig has not.
   *   Each missing one is an error, and then no site is placed.
   */
  read(
    frameOf: (link: string) => IAutoMovieRigidTransform | undefined,
  ): IAutoMovieResult<readonly IHumanPlacedSite[], IAutoMovieCompilerFinding, null>;
}
