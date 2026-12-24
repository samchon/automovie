
import * as implementation from "../../internal/loft/engineLoftViewSource";
import type { IAutoMovieLoftViewSource } from "./IAutoMovieLoftViewSource";

/** Original scalar preparation retained for a direct view-generated field. */
export namespace AutoMovieGeometryLoftViewSource {
  /**
   * Prepare direct shoulder/top ownership; null explicitly leaves generic girth
   * unchanged.
   */
  export function create(
    part: IAutoMovieLoftViewSource.IInput,
  ): IAutoMovieLoftViewSource.IResult | null {
    return implementation.create(part);
  }
}
