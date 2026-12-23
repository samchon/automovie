import {
  IAutoMovieGeometryResult,
  type IAutoMovieGeometryError,
  type IAutoMovieGeometryMeasurementInput,
  type IAutoMovieGeometryQueryGround,
  type IAutoMovieReadGeometryGround,
  type IAutoMovieResult,
} from "@automovie/interface";

import { prepareGeometryGround } from "./prepareGeometryGround";

/**
 * Answer terrain height, surface id and walkability under a world XZ point in
 * metres, including the explicit off-world result.
 */
export function measureGeometryGround(
  props: IAutoMovieGeometryMeasurementInput,
  request: IAutoMovieGeometryQueryGround,
): IAutoMovieResult<IAutoMovieGeometryResult, IAutoMovieGeometryError, null> {
  const sample: IAutoMovieReadGeometryGround.IResult = prepareGeometryGround(
    props.design.world,
  )(
    request.point,
  );

  // @todo `IAutoMovieGeometryResultGround` has one surface and a height that
  // cannot be absent. Once it lists every surface at the point, answer the list,
  // so that a bridge and the road under it both appear and a point over nothing
  // has no height. Until then `surface: null` is what marks absent ground.
  return {
    success: true,
    value: {
      kind: "ground",
      height: sample.height,
      surface: sample.surface,
      walkable: sample.walkable,
    },
  };
}
