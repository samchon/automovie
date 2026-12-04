import type { AutoMovieVector3Tuple, IAutoMovieHumanHeadTapeSource, IAutoMovieHumanHeadTapeStation } from "@automovie/interface";

import { prepare } from "./prepare";

export function create(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  ends: IAutoMovieHumanHeadTapeStation.CreateEnds,
): IAutoMovieHumanHeadTapeStation.IOutput {
  const endpoints: Map<number, IAutoMovieHumanHeadTapeStation.IPrepared> =
    new Map();

  /*
   * A new arbitrary station is transient until a successful endpoint query.
   */
  function at(station: number): IAutoMovieHumanHeadTapeStation.IPrepared {
    return endpoints.get(station) ?? prepare(reader, station);
  }

  /*
   * Retention follows successful evaluation and is bounded by the two actual
   * endpoints.
   */
  function retain(source: IAutoMovieHumanHeadTapeStation.IPrepared): void {
    if (source.station === ends[0] || source.station === ends[1])
      endpoints.set(source.station, source);
  }
  return {
    point(
      station: number,
      phase: number,
    ): IAutoMovieHumanHeadTapeStation.IValue {
      const source: IAutoMovieHumanHeadTapeStation.IPrepared = at(station);
      const point: AutoMovieVector3Tuple = source.point(phase);
      retain(source);
      return { point, source };
    },
    value(
      station: number,
      phase: number,
      selected?: IAutoMovieHumanHeadTapeStation.IPrepared,
    ): IAutoMovieHumanHeadTapeStation.IReading {
      const source: IAutoMovieHumanHeadTapeStation.IPrepared =
        selected ?? at(station);
      if (source.reader !== reader || source.station !== station)
        throw new Error(
          "Head tape selected station belongs to another source trial",
        );
      const value: IAutoMovieHumanHeadTapeStation.IReading =
        source.value(phase);
      retain(source);
      return value;
    },
  };
}
