import type { IAutoMovieHumanHeadTapeSource } from "@automovie/interface";
import { AutoMovieHumanHeadTapeStation } from "../../../generation/AutoMovieHumanHeadTapeStation";

import { path } from "./path";

export function at(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  plane: IAutoMovieHumanHeadTapeSource.IPlane,
  phase: number,
): IAutoMovieHumanHeadTapeSource.IReading {
  return path(
    reader,
    plane,
    phase,
    AutoMovieHumanHeadTapeStation.create(reader, [
      plane.range.start,
      plane.range.end,
    ]),
  );
}
