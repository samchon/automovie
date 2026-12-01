import type { IAutoMovieStageLightDirectional } from "./IAutoMovieStageLightDirectional";

/** The earlier directional spelling, without `type`. */
export interface IAutoMovieStageLightLegacyDirectional extends Omit<
  IAutoMovieStageLightDirectional,
  "type"
> {
  /** Absent on the earlier directional spelling. */
  type?: undefined;
}
