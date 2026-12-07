import type {
  IAutoMoviePointSubjectBox,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

export function pointSubjectBox(
  point: IAutoMovieVector3,
  extent: IAutoMoviePointSubjectBox.IExtent,
): IAutoMovieSubjectBox {
  return {
    min: { x: point.x, y: point.y + extent.min, z: point.z },
    max: { x: point.x, y: point.y + extent.max, z: point.z },
  };
}
