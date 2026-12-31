import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPlacedSite } from "./IHumanPlacedSite";

/** Sites of one body, measured once. */
export interface IHumanSites {
  /** Usable measurements keyed by their original zero-based request indices. */
  readonly sites: readonly (IAutoMovieModelProducts.ISite & { readonly index: number })[];

  /**
   * Place them on the links of a posed rig, in the order in which they were asked for.
   *
   * @param frameOf Place of a link in the world by its id, `undefined` for one that the rig has not.
   *   Each missing link omits its own sites. The result carries the measurement
   *   findings followed by the placement findings, even on repeated reads.
   */
  read(
    frameOf: (link: string) => IAutoMovieRigidTransform | undefined,
  ): IAutoMovieResult<readonly IHumanPlacedSite[], IAutoMovieCompilerFinding, readonly IHumanPlacedSite[] | null>;
}
