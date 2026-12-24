import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentDetail as Detail,
  IAutoMovieVector3,
} from "@automovie/interface";

import { deliveryCropNdc } from "../camera-projection/deliveryCropNdc";

/**
 * Prepare the test whether an actor's cloth can be in the picture on its way within the
 * lookahead.
 *
 * The bound is outside when it lies beyond one plane at both ends of the way: Assarsson
 * and Möller, "Optimized View Frustum Culling Algorithms for Bounding Boxes" (2000),
 * section 2. It keeps every cloth in the picture and may keep one just beside it. The
 * upright cylinder reaches `h |n·up| + r |n × up|` along a plane's normal, less than the
 * sphere around it wherever the plane is steep.
 */
export function prepareClothFrustum(
  { camera, aspect, near, far, crop: window }: Detail.ICamera,
  halfY: number,
): (
  actor: Detail.IActor,
  center: IAutoMovieVector3,
  way: IAutoMovieVector3,
) => boolean {
  const crop = deliveryCropNdc(window);
  const halfX: number = halfY * aspect;
  const side = (x: number, y: number, z: number): IPlane => ({
    normal: V.normalize({ x, y, z }),
    offset: 0,
  });
  const planes: readonly IPlane[] = [
    { normal: { x: 0, y: 0, z: -1 }, offset: near },
    { normal: { x: 0, y: 0, z: 1 }, offset: -far },
    side(1, 0, halfX * crop.left),
    side(-1, 0, -halfX * crop.right),
    side(0, 1, halfY * crop.bottom),
    side(0, -1, -halfY * crop.top),
  ];
  const up: IAutoMovieVector3 = Q.rotateVector(Q.inverse(camera.rotation), {
    x: 0,
    y: 1,
    z: 0,
  });
  const steep: readonly number[] = planes.map(({ normal }) =>
    Math.abs(V.dot(normal, up)),
  );
  return ({ sphere: { radius }, cylinder }, center, way) => planes.every(
    ({ normal, offset }, i) => {
      const reach: number = cylinder
        ? Math.min(
            radius,
            cylinder.halfHeight * steep[i]! + cylinder.radius * Math.sqrt(Math.max(0, 1 - steep[i]! ** 2)),
          )
        : radius;
      return V.dot(normal, center) + Math.max(0, V.dot(normal, way)) + reach >= offset;
    },
  );
}

/** A side of the picture's pyramid in the camera's frame, inside where `normal · p >= offset`. */
interface IPlane {
  readonly normal: IAutoMovieVector3;
  readonly offset: number;
}
