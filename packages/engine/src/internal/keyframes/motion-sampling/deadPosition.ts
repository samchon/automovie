import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

export function deadPosition(
  from: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  seconds: number,
  to: IAutoMovieVector3,
  fade: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.prepareLerp(
    AutoMovieEngineVector3.add(
      from,
      AutoMovieEngineVector3.scale(velocity, seconds),
    ),
    to,
  )(fade);
}
