import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { SOCK_FACE_PADDING_AXES } from "./SOCK_FACE_PADDING_AXES";

/** The endpoints about their centre, each padded both ways on every axis. */
export function padSockFacePoints(
  endpoints: readonly IAutoMovieVector3[],
  centre: IAutoMovieVector3,
): IAutoMovieVector3[] {
  return endpoints.flatMap(
    (endpoint: IAutoMovieVector3): IAutoMovieVector3[] => {
      const point: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        endpoint,
        centre,
      );
      return SOCK_FACE_PADDING_AXES.flatMap(
        (axis: IAutoMovieVector3): IAutoMovieVector3[] => [
          AutoMovieCoreVector3.add(point, axis),
          AutoMovieCoreVector3.subtract(point, axis),
        ],
      );
    },
  );
}
