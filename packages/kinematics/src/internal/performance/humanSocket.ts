import { AutoMovieGeometryRotationOperations as Rotation } from "@automovie/geometry";
import type { IAutoMovieModelProducts } from "@automovie/interface";

export function humanSocket(
  { bone, point, normal, forward }: IAutoMovieModelProducts.IHumanoidSite,
) {
  return {
    bone,
    frame: {
      position: point,
      rotation: Rotation.aimPlane(
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        normal,
        forward,
        0,
      ),
    },
  };
}
