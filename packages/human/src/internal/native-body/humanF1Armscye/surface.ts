import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import { AutoMovieHumanLandmarkSurface } from "../../../generation/AutoMovieHumanLandmarkSurface";

import { LANDMARKS_MM } from "./LANDMARKS_MM";

export function surface(thorax: IAutoMovieHumanSegmentFrame, shoulder: readonly number[], elbow: readonly number[]): AutoMovieHumanLandmarkSurface.ISurface {
  function world(local: readonly number[]): [number, number, number] {
    return [0, 1, 2].map(
      (k: number): number => thorax.origin[k]! + local[0]! * thorax.axes[0][k]! + local[1]! * thorax.axes[1][k]! + local[2]! * thorax.axes[2][k]!,
    ) as [number, number, number];
  }
  return AutoMovieHumanLandmarkSurface.create(
    shoulder,
    LANDMARKS_MM.map(world),
    elbow,
  );
}
