import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ILoftCapReadJetResultValue } from "./ILoftCapReadJetResultValue";

/** Original-cap station preparation shared by the cap reader and loft jet cache. */
export namespace ILoftCapRead {
  /**
   * Prepared local section and actual frame derivatives at a station owned by
   * an original cap. The native callback takes polar radians and returns fresh
   * local vectors. The three copied frame rows are value, first and second
   * physical-station derivatives, each packed as [origin.xyz, u.xyz, v.xyz].
   * The origin uses mm, unitless and 1/mm. The axes use unitless, 1/mm and
   * 1/mm².
   *
   * A station without a cap succeeds with null. A collapsed cap or unavailable
   * derivative returns its finding.
   */
  export type IJetResult = IAutoMovieResult<ILoftCapReadJetResultValue | null, IAutoMovieGeometryError, null>;
}
