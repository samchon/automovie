import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { SOCK_FACE_PADDING_AXES } from "./SOCK_FACE_PADDING_AXES";

/** The endpoints about their centre, each padded both ways on every axis. */
export function padSockFacePoints(
  endpoints: readonly IAutoMovieVector3[],
  centre: IAutoMovieVector3,
): IAutoMovieVector3[] {
  return endpoints.flatMap(
    (endpoint: IAutoMovieVector3): IAutoMovieVector3[] => {
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        endpoint,
        centre,
      );
      return SOCK_FACE_PADDING_AXES.flatMap(
        (axis: IAutoMovieVector3): IAutoMovieVector3[] => [
          AutoMovieEngineVector3.add(point, axis),
          AutoMovieEngineVector3.subtract(point, axis),
        ],
      );
    },
  );
}
