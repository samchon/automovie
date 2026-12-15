import type { IAutoMovieHumanHeadTapeSource } from "@automovie/interface";

import { humanHeadTapeStationCreate } from "../head-tape-station/humanHeadTapeStationCreate";
import { humanHeadTapeSourcePath } from "./humanHeadTapeSourcePath";

/**
 * Read the actual regular path and its analytic implicit tangent.
 */
export function humanHeadTapeSourceAt(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  plane: IAutoMovieHumanHeadTapeSource.IPlane,
  phase: number,
): IAutoMovieHumanHeadTapeSource.IReading {
  return humanHeadTapeSourcePath(
    reader,
    plane,
    phase,
    humanHeadTapeStationCreate(reader, [plane.range.start, plane.range.end]),
  );
}
