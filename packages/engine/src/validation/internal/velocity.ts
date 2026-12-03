import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

export function velocity(
  poses: readonly (readonly IAutoMovieVector3[])[],
  frame: number,
  prev: number,
  bone: number,
  rate: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      poses[frame]![bone]!,
      poses[prev]![bone]!,
    ),
    rate,
  );
}
