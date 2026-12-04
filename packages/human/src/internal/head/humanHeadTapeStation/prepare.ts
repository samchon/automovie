import { AutoMovieEngineLoftSectionNative, AutoMovieEngineLoftViewRead } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHeadTapeSource, IAutoMovieHumanHeadTapeStation, IAutoMovieLoftSectionFrame, IAutoMovieLoftSectionNative } from "@automovie/interface";

import { vector } from "./vector";

export function prepare(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  station: number,
): IAutoMovieHumanHeadTapeStation.IPrepared {
  const inputsResult = AutoMovieEngineLoftViewRead.values(
    reader.source,
    station,
  );
  if (!inputsResult.success)
    throw new Error(`Head tape original value: ${inputsResult.reason}`);
  const inputs = inputsResult.value;
  let curve: IAutoMovieLoftSectionNative.ICurve | undefined;
  let pointReader: ((phase: number) => AutoMovieVector3Tuple) | undefined;

  /*
   * Only an explicit actual evaluation constructs this immutable numeric
   * station.
   */
  function native(): IAutoMovieLoftSectionNative.ICurve {
    curve ??= AutoMovieEngineLoftSectionNative.curve(inputs);
    return curve;
  }
  return {
    reader,
    station,
    point(phase: number): AutoMovieVector3Tuple {
      if (pointReader !== undefined) return pointReader(phase);
      const frame: IAutoMovieLoftSectionFrame = reader.part.axis.at(station);
      function read(phi: number): AutoMovieVector3Tuple {
        return vector(frame, native().point(phi)).map(
          (x: number, i: number): number => x + frame.origin[i]!,
        ) as AutoMovieVector3Tuple;
      }
      const value: AutoMovieVector3Tuple = read(phase);
      pointReader = read;
      return value;
    },
    value(phase: number): IAutoMovieHumanHeadTapeStation.IReading {
      const frame: IAutoMovieLoftSectionFrame = reader.part.axis.at(station);
      const local: IAutoMovieHumanHeadTapeStation.IReading["local"] =
        native().phase(phase);
      const point: AutoMovieVector3Tuple = vector(frame, local.p).map(
        (x: number, i: number): number => x + frame.origin[i]!,
      ) as AutoMovieVector3Tuple;
      return { point, frame, local };
    },
  };
}
