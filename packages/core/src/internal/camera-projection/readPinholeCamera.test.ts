import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieInspectionCamera,
  IAutoMoviePinholeCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { readPinholeCamera } from "./readPinholeCamera";

describe("readPinholeCamera", (): void => {
  test("states a symmetric lens about the raster's middle, looking down +Z", (): void => {
    const camera: IAutoMoviePinholeCamera = readPinholeCamera(
      applied(frustum(-2, 2, -1, 1)),
    );
    // Half the raster spans two metres across and one up at one metre ahead.
    assert.deepEqual([camera.fx, camera.fy, camera.cx, camera.cy], [50, 50, 100, 50]);
    // A half turn about X carries WebGL's camera axes onto COLMAP's.
    assert.ok(qclose(camera.rotation, { x: 1, y: 0, z: 0, w: 0 }));
    assert.ok(vclose(camera.translation, { x: 0, y: 0, z: 0 }));
  });

  test("recovers COLMAP's nominal pinhole parameters from the frustum they open", (): void => {
    // `TEST(Pinhole, Nominal)`, on an 800 by 1000 raster.
    const fx: number = 651.123;
    const fy: number = 655.123;
    const cx: number = 386.123;
    const cy: number = 511.123;
    const camera: IAutoMoviePinholeCamera = readPinholeCamera(
      applied(
        frustum(-cx / fx, (800 - cx) / fx, (cy - 1000) / fy, cy / fy),
        IDENTITY,
        800,
        1000,
      ),
    );
    near([camera.fx, camera.fy, camera.cx, camera.cy], [fx, fy, cx, cy]);
    // Its round trip: one pixel's ray, at three depths.
    for (const w of [0.5, 1, 2])
      near(
        imgFromWorld(camera, {
          x: (w * (100.5 - cx)) / fx,
          y: (-w * (200.5 - cy)) / fy,
          z: -w,
        }),
        [100.5, 200.5, w],
      );
  });

  test("puts a world point on the pixel its turned and moved camera sees it at", (): void => {
    const camera: IAutoMoviePinholeCamera = readPinholeCamera(
      applied(frustum(-2, 2, -1, 1), FACING_LEFT),
    );
    // Ten metres ahead along -X, one to the camera's right (-Z), two above.
    near(imgFromWorld(camera, { x: -9, y: 4, z: 2 }), [105, 40, 10]);
    // The stated centre, -inverse(R)T, is where the camera stands.
    const centre: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(camera.rotation),
      camera.translation,
    );
    near([-centre.x, -centre.y, -centre.z], [1, 2, 3]);
  });

  test("moves the principal point and the focal length with an off-centre crop", (): void => {
    // The right half and the top half of the symmetric gate, at the same raster.
    const camera: IAutoMoviePinholeCamera = readPinholeCamera(
      applied(frustum(0, 2, 0, 1)),
    );
    assert.deepEqual([camera.fx, camera.fy, camera.cx, camera.cy], [100, 100, 0, 100]);
    near(imgFromWorld(camera, { x: 1, y: 0.25, z: -1 }), [100, 75, 1]);
  });

  test("refuses matrices no pinhole camera states", (): void => {
    const lens: number[] = frustum(-2, 2, -1, 1);
    const orthographic: number[] = [0.5, 0, 0, 0, 0, 1, 0, 0, 0, 0, -0.02, 0, 0, 0, -1, 1];
    const skewed: number[] = [...lens.slice(0, 4), 0.1, ...lens.slice(5)];
    const transposed: number[] = lens.map(
      (_: number, index: number): number => lens[(index % 4) * 4 + Math.floor(index / 4)]!,
    );
    for (const viewToClip of [orthographic, skewed, transposed])
      assert.throws(
        (): unknown => readPinholeCamera(applied(viewToClip)),
        /^RangeError: A pinhole camera needs a perspective projection without skew/,
      );
    const scaled: number[] = [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1];
    const mirrored: number[] = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    for (const worldToView of [scaled, mirrored])
      assert.throws(
        (): unknown => readPinholeCamera(applied(lens, worldToView)),
        /^RangeError: A pinhole camera needs a rigid view/,
      );
  });
});

/** A camera at (1, 2, 3) turned a quarter turn left, so it looks along -X. */
const FACING_LEFT: readonly number[] = [
  0, 0, 1, 0,
  0, 1, 0, 0,
  -1, 0, 0, 0,
  3, -2, -1, 1,
];

const IDENTITY: readonly number[] = [
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, 0, 1,
];

/** The column-major frustum of `glFrustum` over a near plane one metre away. */
function frustum(
  left: number,
  right: number,
  bottom: number,
  top: number,
): number[] {
  return [
    2 / (right - left), 0, 0, 0,
    0, 2 / (top - bottom), 0, 0,
    (right + left) / (right - left), (top + bottom) / (top - bottom), -1.02, -1,
    0, 0, -2.02, 0,
  ];
}

function applied(
  viewToClip: readonly number[],
  worldToView: readonly number[] = IDENTITY,
  width: number = 200,
  height: number = 100,
): IAutoMovieInspectionCamera.IProjectionIdentity {
  return { width, height, worldToView, viewToClip, layers: 1 };
}

/** COLMAP `PinholeCameraModel::ImgFromCam` after the stated pose, then depth. */
function imgFromWorld(
  camera: IAutoMoviePinholeCamera,
  point: IAutoMovieVector3,
): number[] {
  const turned: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    camera.rotation,
    point,
  );
  const u: number = turned.x + camera.translation.x;
  const v: number = turned.y + camera.translation.y;
  const w: number = turned.z + camera.translation.z;
  return [(camera.fx * u) / w + camera.cx, (camera.fy * v) / w + camera.cy, w];
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [index, value] of expected.entries())
    assert.ok(
      nclose(actual[index]!, value, 1e-9),
      `${actual.join(", ")} is not ${expected.join(", ")}`,
    );
}
