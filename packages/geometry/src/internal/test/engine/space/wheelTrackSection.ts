import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieGeometryGroundImprint } from "../../../../space/AutoMovieGeometryGroundImprint";

/** Create a one-square-metre wheel contact at the supplied time and position. */
export function wheelTrackSection(
  start: number,
  end: number,
  x: number,
  load: number,
): AutoMovieGeometryGroundImprint.IContact {
  return {
    start,
    end,
    load,
    outline: (): readonly IAutoMovieVector3[] => [
      { x, y: 0, z: -0.25 },
      { x, y: 0, z: 0.25 },
      { x: x + 2, y: 0, z: 0.25 },
      { x: x + 2, y: 0, z: -0.25 },
    ],
  };
}
