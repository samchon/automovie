import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { picturePoint } from "./picturePoint";

/**
 * Determine whether a world point (e.g. a performer's face) is seen in a
 * planar rectangular mirror from `view`, returning its reflected world image,
 * mirror hit point and normalised picture coordinates (y down) (#8800 G1).
 */
export function mirrorPicturePoint(
  view: Pick<IAutoMovieFilmView, "camera" | "projection">,
  mirror: {
    readonly center: IAutoMovieVector3;
    readonly normal: IAutoMovieVector3;
    readonly right: IAutoMovieVector3;
    readonly up: IAutoMovieVector3;
    readonly width: number;
    readonly height: number;
  },
  point: IAutoMovieVector3,
):
  | {
      readonly visible: true;
      readonly picture: IAutoMovieVector2;
      readonly reflectedPoint: IAutoMovieVector3;
      readonly mirrorHit: IAutoMovieVector3;
    }
  | {
      readonly visible: false;
      readonly reason:
        | "behind-mirror"
        | "camera-behind-mirror"
        | "outside-mirror-bounds"
        | "outside-picture";
    } {
  if (
    !Number.isFinite(mirror.width) ||
    !Number.isFinite(mirror.height) ||
    mirror.width <= 0 ||
    mirror.height <= 0 ||
    !Number.isFinite(mirror.center.x) ||
    !Number.isFinite(mirror.center.y) ||
    !Number.isFinite(mirror.center.z) ||
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    !Number.isFinite(point.z)
  ) {
    return { visible: false, reason: "behind-mirror" };
  }
  const nLen: number = Math.sqrt(
    mirror.normal.x * mirror.normal.x +
      mirror.normal.y * mirror.normal.y +
      mirror.normal.z * mirror.normal.z,
  );
  const rLen: number = Math.sqrt(
    mirror.right.x * mirror.right.x +
      mirror.right.y * mirror.right.y +
      mirror.right.z * mirror.right.z,
  );
  const uLen: number = Math.sqrt(
    mirror.up.x * mirror.up.x +
      mirror.up.y * mirror.up.y +
      mirror.up.z * mirror.up.z,
  );
  if (
    !Number.isFinite(nLen) ||
    nLen <= 0 ||
    !Number.isFinite(rLen) ||
    rLen <= 0 ||
    !Number.isFinite(uLen) ||
    uLen <= 0
  ) {
    return { visible: false, reason: "behind-mirror" };
  }
  const n: IAutoMovieVector3 = {
    x: mirror.normal.x / nLen,
    y: mirror.normal.y / nLen,
    z: mirror.normal.z / nLen,
  };
  const rightUnit: IAutoMovieVector3 = {
    x: mirror.right.x / rLen,
    y: mirror.right.y / rLen,
    z: mirror.right.z / rLen,
  };
  const upUnit: IAutoMovieVector3 = {
    x: mirror.up.x / uLen,
    y: mirror.up.y / uLen,
    z: mirror.up.z / uLen,
  };

  const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
    a.x * b.x + a.y * b.y + a.z * b.z;

  const camDist: number = dot(
    AutoMovieGeometryVector3.subtract(view.camera.position, mirror.center),
    n,
  );
  if (!Number.isFinite(camDist) || camDist <= 0) {
    return { visible: false, reason: "camera-behind-mirror" };
  }

  const pointDist: number = dot(
    AutoMovieGeometryVector3.subtract(point, mirror.center),
    n,
  );
  if (!Number.isFinite(pointDist) || pointDist <= 0) {
    return { visible: false, reason: "behind-mirror" };
  }

  const reflectedPoint: IAutoMovieVector3 = {
    x: point.x - 2 * pointDist * n.x,
    y: point.y - 2 * pointDist * n.y,
    z: point.z - 2 * pointDist * n.z,
  };

  // Intersect ray from camera to reflected virtual image with the mirror plane.
  const denom: number = camDist + pointDist;
  const t: number = camDist / denom;
  const mirrorHit: IAutoMovieVector3 = {
    x: view.camera.position.x + t * (reflectedPoint.x - view.camera.position.x),
    y: view.camera.position.y + t * (reflectedPoint.y - view.camera.position.y),
    z: view.camera.position.z + t * (reflectedPoint.z - view.camera.position.z),
  };

  const relHit: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    mirrorHit,
    mirror.center,
  );
  const localU: number = dot(relHit, rightUnit);
  const localV: number = dot(relHit, upUnit);
  if (
    Math.abs(localU) > mirror.width * 0.5 ||
    Math.abs(localV) > mirror.height * 0.5
  ) {
    return { visible: false, reason: "outside-mirror-bounds" };
  }

  const picture: IAutoMovieVector2 | null = picturePoint(view, reflectedPoint);
  if (
    picture === null ||
    picture.x < 0 ||
    picture.x > 1 ||
    picture.y < 0 ||
    picture.y > 1
  ) {
    return { visible: false, reason: "outside-picture" };
  }

  return { visible: true, picture, reflectedPoint, mirrorHit };
}
