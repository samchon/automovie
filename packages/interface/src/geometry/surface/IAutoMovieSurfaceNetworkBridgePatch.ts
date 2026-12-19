import type { IAutoMovieSurfaceNetwork } from "./IAutoMovieSurfaceNetwork";

/**
 * Rows of Hermite curves from one loop to another.
 *
 * Loop point `k` of `from` joins loop point `k` of `to`; both loops run
 * counterclockwise about the direction of travel from `from` to `to`, and
 * have the same count. Column `k` is `H(t) = h00 A + h10 m T_A + h01 B + h11
 * m T_B` with the cubic Hermite basis, unit directions `T_A` leaving `A` and
 * `T_B` arriving at `B`, and `m = tension * |B - A|`.
 */
export interface IAutoMovieSurfaceNetworkBridgePatch {
  /** Discriminator. */
  type: "bridge";

  /** Name unique among the patches. */
  name: string;

  /** The loop the rows leave. */
  from: IAutoMovieSurfaceNetwork.ILoop;

  /** The loop the rows arrive at. */
  to: IAutoMovieSurfaceNetwork.ILoop;

  /** Faces along `t` by tier. */
  rows: IAutoMovieSurfaceNetwork.ICounts;

  /** Tangent length over chord length; omitted, 1. */
  tension?: number;

  /** The patch's rectangle in texture space; omitted, the sampler assigns one. */
  uv?: IAutoMovieSurfaceNetwork.IUvRect;

  /** Optional semantic region name for the patch's cage faces. */
  semanticTag?: string;
}
