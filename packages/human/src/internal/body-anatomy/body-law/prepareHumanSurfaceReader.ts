import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { HumanSurfaceReader } from "./HumanSurfaceReader";
import { prepareHumanMeasurementReader } from "./prepareHumanMeasurementReader";

/** Give every caller its own mesh streams, including on the first read. */
export function prepareHumanSurfaceReader(
  realize: HumanSurfaceReader,
): HumanSurfaceReader {
  return prepareHumanMeasurementReader(realize, copy);

  function copy(
    source: IAutoMovieConstructionRealization.IMesh,
  ): IAutoMovieConstructionRealization.IMesh {
    return {
      positions: source.positions.slice(),
      indices: source.indices.slice(),
      coordinates: source.coordinates.slice(),
      owners: source.owners.slice(),
    };
  }
}
