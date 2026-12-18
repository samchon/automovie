import type { IAutoMovieSurfaceNetwork } from "../surface/IAutoMovieSurfaceNetwork";

/** A rectangle of a sweep's domain. */
export interface IAutoMovieSurfaceNetworkSweepPatch {
  /** Discriminator. */
  type: "sweep";

  /** Name unique among the patches. */
  name: string;

  /** Name of the sweep. */
  sweep: string;

  /**
   * Increasing range of `u` within 0 to 1; `t` runs from `start` to `end`.
   */
  u: IAutoMovieSurfaceNetwork.IParameterRange;

  /**
   * Increasing range of `v`, at most one turn; `s` runs from `start` to `end`.
   */
  v: IAutoMovieSurfaceNetwork.IParameterRange;

  /** Faces along `t` by tier. */
  rows: IAutoMovieSurfaceNetwork.ICounts;

  /** Faces along `s` by tier. */
  columns: IAutoMovieSurfaceNetwork.ICounts;

  /** The patch's rectangle in texture space; omitted, the sampler assigns one. */
  uv?: IAutoMovieSurfaceNetwork.IUvRect;

  /** Optional semantic region name for the patch's cage faces. */
  semanticTag?: string;
}
