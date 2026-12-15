import type { IAutoMovieViewPart } from "@automovie/interface";

import { humanNativeCalipersRead } from "../../../internal/calibration/native-calipers/humanNativeCalipersRead";

/** Reads physical conic-wall calipers from actual native sources. */
export namespace AutoMovieHumanNativeCalipers {
  /**
   * Read a declared caliper on its actual native source and owned domain.
   */
  export function read(
    part: IAutoMovieViewPart,
    station: number,
  ): IReadResult {
    return humanNativeCalipersRead(part, station);
  }

  /** The result of `read`. */
  export interface IReadResult {
    /** The wall's extent along the section chart's `u` axis, mm. */
    depth: number;

    /** The wall's extent along the section chart's `v` axis, mm. */
    breadth: number;
  }
}
