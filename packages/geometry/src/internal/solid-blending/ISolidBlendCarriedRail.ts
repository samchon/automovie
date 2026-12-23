
import type { ISolidBlendRailSeam } from "./ISolidBlendRailSeam";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/** Continue a single-face arclength merge from its actual boundary charts. */
/** A realized strip and the reciprocal chart readers of its two rails. */
export interface ISolidBlendCarriedRail {
  surface: IAutoMovieSolidSurface;
  start: ISolidBlendRailSeam;
  end: ISolidBlendRailSeam;
  /** Across-strip resolution needed by the co-normal repair. */
  minimumRows?: number;
}
