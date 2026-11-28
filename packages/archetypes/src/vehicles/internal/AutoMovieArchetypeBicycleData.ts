import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

export namespace AutoMovieArchetypeBicycleData {
  /*
   * A provisional band in metres from a secondary source.
   */
  export function m(
    minimum: number,
    maximum: number,
    source: string,
  ): IAutoMovieArchetypeBand {
    return AutoMovieArchetypeBand.of("m", minimum, maximum, source, true);
  }

  /*
   * Frame geometry no source gave.
   */
  export const GEOMETRY: string =
    "typical road frame geometry; maker geometry charts could not be opened";
}
