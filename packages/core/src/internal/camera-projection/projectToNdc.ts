import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieProjectToNdc,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCameraLocal } from "./prepareCameraLocal";
import { prepareNdcProjection } from "./prepareNdcProjection";

export function projectToNdc(
  camera: IAutoMovieResolvedCamera,
  point: IAutoMovieVector3,
  halfY: number,
  aspect: number,
  crop?: IAutoMovieDeliveryCrop,
): IAutoMovieProjectToNdc.IResult {
  return prepareNdcProjection(halfY, aspect, crop)(
    prepareCameraLocal(camera)(point),
  );
}
