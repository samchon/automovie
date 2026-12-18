import type { IAutoMovieSurfaceNetwork } from "./IAutoMovieSurfaceNetwork";

/** A patch bounded by four edges, filled by the Coons patch of its boundary. */
export interface IAutoMovieSurfaceNetworkCoonsPatch {
  /** Discriminator. */
  type: "coons";

  /** Name unique among the patches. */
  name: string;

  /**
   * The boundary counterclockwise from outside: the bottom from `s` 0 to 1 at
   * `t` 0, the right side from `t` 0 to 1, the top from `s` 1 to 0 and the
   * left side from `t` 1 to 0, each ending where the next begins. Opposite
   * sides have equal counts.
   */
  sides: [
    IAutoMovieSurfaceNetwork.IEdge,
    IAutoMovieSurfaceNetwork.IEdge,
    IAutoMovieSurfaceNetwork.IEdge,
    IAutoMovieSurfaceNetwork.IEdge,
  ];

  /** The patch's rectangle in texture space; omitted, the sampler assigns one. */
  uv?: IAutoMovieSurfaceNetwork.IUvRect;

  /** Optional semantic region name for the patch's cage faces. */
  semanticTag?: string;
}
