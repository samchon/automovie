import type {
  IAutoMovieGeometryError,
  IAutoMovieGeometryMeasurementInput,
  IAutoMovieGeometryQueryGround,
  IAutoMovieGeometryResult,
  IAutoMovieGeometryResultGround,
  IAutoMovieResult,
} from "@automovie/interface";

import { listGeometryGround } from "./listGeometryGround";

/**
 * Answer terrain height, surface id and walkability under a world XZ point in
 * metres, including the explicit off-world result, and list every surface that
 * lies there.
 */
export function measureGeometryGround(
  props: IAutoMovieGeometryMeasurementInput,
  request: IAutoMovieGeometryQueryGround,
): IAutoMovieResult<IAutoMovieGeometryResult, IAutoMovieGeometryError, null> {
  const surfaces: IAutoMovieGeometryResultGround.ISurface[] = listGeometryGround(props.design.world)(
    request.point,
  );
  return {
    success: true,
    value: {
      kind: "ground",
      ...(surfaces[0] ?? { height: 0, surface: null, walkable: false }),
      surfaces,
    },
  };
}
