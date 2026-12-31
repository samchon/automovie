import { vclose } from "@automovie/config";
import type { IAutoMovieFilmView, IAutoMovieResolvedCamera, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { aimRotation } from "./aimRotation";
import { axialDepth } from "./axialDepth";
import { blurDiameter } from "./blurDiameter";
import { exposure } from "./exposure";
import { fitGroup } from "./fitGroup";
import * as fitSingleModule from "./fitSingle";
import { mirrorPicturePoint } from "./mirrorPicturePoint";
import { picturePoint } from "./picturePoint";
import { prepareAxialDepth } from "./prepareAxialDepth";
import { preparePicturePoint } from "./preparePicturePoint";
import { prepareSingle } from "./prepareSingle";
import { projection } from "./projection";
import { rail } from "./rail";
import { regionCentre } from "./regionCentre";

const lens: IAutoMovieFilmView["lens"] = {
  near: 1, far: 20, focalLength: 20, sensorWidth: 40, sensorHeight: 20, shiftX: 10, shiftY: 0,
};
const camera: IAutoMovieResolvedCamera = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function fitSingle(
  input: Parameters<typeof fitSingleModule.fitSingle>[0],
  goal: Parameters<typeof prepareSingle>[1],
): IAutoMovieResolvedCamera | null {
  const gate: ReturnType<typeof prepareSingle> = prepareSingle(input.projection, goal);
  return gate && fitSingleModule.fitSingle(input, gate);
}

test("fits actual limiting points to a shifted gate and rejects behind-camera projection", (): void => {
  const p: IAutoMovieFilmView.IProjection | null = projection(lens);
  assert.ok(p);
  assert.equal(p.left, -0.5);
  assert.equal(p.right, 1.5);
  const a: IAutoMovieVector3 = { x: -2, y: 0, z: 0 };
  const b: IAutoMovieVector3 = { x: 2, y: 0, z: 0 };
  const fit: IAutoMovieResolvedCamera | null = fitGroup(camera.rotation, p, [a, b]);
  assert.ok(fit);
  assert.deepEqual(fit.position, { x: -1, y: 0, z: 2 });
  const view: Pick<IAutoMovieFilmView, "projection" | "camera"> = { projection: p, camera: fit };
  assert.deepEqual(picturePoint(view, a), { x: 0, y: 0.5 });
  assert.deepEqual(picturePoint(view, b), { x: 1, y: 0.5 });
  assert.equal(picturePoint(view, { x: 1, y: 1, z: 3 }), null);
  assert.equal(fitGroup(camera.rotation, p, [a, a]), null);
  assert.equal(axialDepth(fit, b), 2);
});

test("frames common-depth sites and solves nearly level support through the shifted gate", (): void => {
  const gate = projection(lens)!;
  const high = { x: 0, y: 2, z: 0 };
  const low = { x: 0, y: 0, z: 0 };
  const goal = { top: 0.25, bottom: 0.75, point: { x: 0.25, y: 0.5 }, bearing: { x: 0, y: 0, z: 1 } };
  const input = { points: [high, low], projection: gate };
  const pose = fitSingle(input, goal);
  assert.ok(pose);
  assert.deepEqual(pose.position, { x: 0, y: 1, z: 4 });
  assert.deepEqual(picturePoint({ camera: pose, projection: gate }, high), { x: 0.25, y: 0.25 });
  assert.deepEqual(picturePoint({ camera: pose, projection: gate }, low), { x: 0.25, y: 0.75 });
  const turned = { ...goal, bearing: { x: 3, y: 0, z: 4 } };
  const other = { x: 4, y: 0, z: -3 };
  const level = fitSingle({ ...input, points: [high, other] }, turned);
  const moved = fitSingle({ ...input, points: [high, { ...other, z: -3 + 2 ** -51 }] }, turned);
  assert.ok(level && moved);
  assert.ok(vclose(level.position, moved.position, 1e-12));
  assert.equal(fitSingle({ ...input, points: [high, high] }, goal), null);
  assert.equal(fitSingle({ ...input, projection: projection({ ...lens, focalLength: 40 })! }, goal)?.position.z, 8);
});

test("fits unequal depths to the requested vertical edges without moving the clipping planes", (): void => {
  const gate: IAutoMovieFilmView.IProjection = projection(lens)!;
  const goal: NonNullable<Parameters<typeof fitSingle>[1]> = {
    top: 0.25, bottom: 0.75, point: { x: 0.25, y: 0.5 }, bearing: { x: 0, y: 0, z: 1 },
  };
  const high: IAutoMovieVector3 = { x: 0, y: 2, z: 0 };
  const low: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  for (const points of [[high, low], [low, high]]) {
    const pose: IAutoMovieResolvedCamera | null = fitSingle({ points, projection: gate }, goal);
    assert.ok(pose);
    const view: Pick<IAutoMovieFilmView, "projection" | "camera"> = { camera: pose, projection: gate };
    assert.deepEqual(picturePoint(view, high), { x: 0.25, y: 0.25 });
    assert.deepEqual(picturePoint(view, low), { x: 0.25, y: 0.75 });
    assert.equal(axialDepth(pose, high), 4.5);
    assert.equal(axialDepth(pose, low), 3.5);
  }
  const points: IAutoMovieVector3[] = [high, low];
  assert.equal(fitSingle({ points, projection: { ...gate, far: 4 } }, goal), null);
  assert.equal(fitSingle({ points, projection: projection({ ...lens, near: 4 })! }, goal), null);
  const deep: IAutoMovieResolvedCamera | null = fitSingle({ points, projection: gate }, { ...goal, bottom: 1 });
  assert.ok(deep);
  assert.ok(Math.abs(picturePoint({ camera: deep, projection: gate }, high)!.y - 0.25) < 1e-12);
  assert.ok(Math.abs(picturePoint({ camera: deep, projection: gate }, low)!.y - 1) < 1e-12);
});

test("a closer interior joint moves the camera until the picture is centred again", (): void => {
  const gate: IAutoMovieFilmView.IProjection = projection(lens)!;
  const goal: Parameters<typeof fitSingle>[1] = {
    top: 0.25, bottom: 0.75, point: { x: 0.25, y: 0.5 }, bearing: { x: 0, y: 0, z: 1 },
  };
  const points: IAutoMovieVector3[] = [
    { x: -1, y: 1, z: 0 }, { x: 1, y: -1, z: 0 }, { x: 0.5, y: 0, z: 2 },
  ];
  const pose: IAutoMovieResolvedCamera | null = fitSingle({ points, projection: gate }, goal);
  assert.ok(pose);
  const view: Pick<IAutoMovieFilmView, "projection" | "camera"> = { camera: pose, projection: gate };
  assert.equal(picturePoint(view, points[2]!)?.x, picturePoint(view, points[1]!)?.x);
  const nearer: IAutoMovieVector3 = { x: 0.75, y: 0, z: 2 };
  const shifted: IAutoMovieResolvedCamera | null = fitSingle({ points: [...points, nearer], projection: gate }, goal);
  assert.ok(shifted && shifted.position.x > pose.position.x);
  const left: number = picturePoint({ camera: shifted, projection: gate }, points[0]!)!.x;
  const right: number = picturePoint({ camera: shifted, projection: gate }, nearer)!.x;
  assert.ok(Math.abs(left + right - 2 * 0.25) < 1e-12);
});

test("separates aperture from gain and measures blur in millimetres", (): void => {
  const settings: IAutoMovieFilmView["settings"] = { aperture: 2, shutter: 0.25, iso: 100, circleOfConfusion: 0.03 };
  assert.deepEqual(exposure({ settings, focalLength: 20 }), { pupilDiameter: 10, exposure: 1 / 19.2 });
  assert.equal(blurDiameter({ focus: 2, lens, pupilDiameter: 10 }, 2), 0);
  assert.equal(blurDiameter({ focus: 2, lens, pupilDiameter: 10 }, 1), 200 / 1980);
  assert.equal(blurDiameter({ focus: 0.02, lens, pupilDiameter: 10 }, 2), null);
});

test("refuses singular aims and samples path distance only inside authored keys", (): void => {
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  assert.equal(aimRotation(camera, camera.position, forward, null), null);
  assert.equal(aimRotation(camera, forward, forward, forward), null);
  assert.equal(aimRotation(camera, { ...forward, z: 1 }, forward, null), null);
  const path: ReturnType<typeof rail> = rail({ type: "path", path: {
    points: [camera.position, { x: 0, y: 0, z: 4 }], join: "straight",
  }, keys: [{ seconds: 1, distance: 0 }, { seconds: 2, distance: 4 }] });
  assert.ok(path);
  assert.equal(path(0), null);
  assert.equal(path(1.5)?.position.z, 2);
  assert.equal(path(3), null);
  const eased: ReturnType<typeof rail> = rail({ type: "path", outside: "hold", path: {
    points: [camera.position, { x: 0, y: 0, z: 4 }], join: "straight",
  }, keys: [{ seconds: 1, distance: 0, easing: "easeIn" }, { seconds: 2, distance: 4 }] });
  assert.ok(eased);
  for (const [second, z] of [[0, 0], [1, 0], [1.5, 1], [2, 4], [3, 4]] as const) assert.equal(eased(second)?.position.z, z);
});

test("preparePicturePoint, prepareAxialDepth and regionCentre prepare camera rotation once and scan points once", (): void => {
  const p: IAutoMovieFilmView.IProjection = projection(lens)!;
  let rotReads: number = 0;
  const trackedCamera: IAutoMovieResolvedCamera = {
    position: { x: 0, y: 1, z: 5 },
    rotation: {
      get x(): number {
        ++rotReads;
        return 0;
      },
      y: 0,
      z: 0,
      w: 1,
    },
  };
  const view = { camera: trackedCamera, projection: p };
  const project = preparePicturePoint(view);
  const afterProjectPrep: number = rotReads;
  assert.ok(afterProjectPrep >= 1);

  const depthOf = prepareAxialDepth(trackedCamera);
  const afterDepthPrep: number = rotReads;
  assert.ok(afterDepthPrep > afterProjectPrep);

  let pointXReads: number = 0;
  const points: IAutoMovieVector3[] = Array.from({ length: 40 }, (_, i) => ({
    get x(): number {
      ++pointXReads;
      return -1 + i * 0.05;
    },
    y: 0.5,
    z: 0,
  }));
  const centre = regionCentre(points);
  assert.ok(centre);
  assert.equal(pointXReads, 40);
  assert.ok(Math.abs(centre.x - (-1 + (-1 + 39 * 0.05)) / 2) < 1e-12);

  for (const point of points) {
    const fastPic = project(point);
    const refPic = picturePoint(
      { camera: { position: trackedCamera.position, rotation: { x: 0, y: 0, z: 0, w: 1 } }, projection: p },
      point,
    );
    assert.deepEqual(fastPic, refPic);
    const fastDepth = depthOf(point);
    const refDepth = axialDepth(
      { position: trackedCamera.position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      point,
    );
    assert.ok(Object.is(fastDepth, refDepth));
  }
  assert.equal(rotReads, afterDepthPrep);

  // Positive control: shifting a point changes both projected screen x and depth.
  const shifted = { x: 1, y: 0.5, z: 2 };
  assert.notDeepEqual(project(shifted), project(points[0]!));
  assert.notEqual(depthOf(shifted), depthOf(points[0]!));
});

test("sees a face in a mirror", (): void => {
  const mirrorLens: IAutoMovieFilmView["lens"] = {
    near: 0.1,
    far: 50,
    focalLength: 35,
    sensorWidth: 36,
    sensorHeight: 24,
    shiftX: 0,
    shiftY: 0,
  };
  const proj: IAutoMovieFilmView.IProjection = projection(mirrorLens)!;
  const view: Pick<IAutoMovieFilmView, "camera" | "projection"> = {
    camera: {
      position: { x: 0, y: 2, z: 5 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    projection: proj,
  };
  const mirror = {
    center: { x: 0.5, y: 2, z: 0 },
    normal: { x: 0, y: 0, z: 1 },
    right: { x: 1, y: 0, z: 0 },
    up: { x: 0, y: 1, z: 0 },
    width: 3,
    height: 2,
  };

  // Face at (1, 2, 3) reflects across plane z = 0 to (1, 2, -3) inside mirror & picture.
  const faceResult = mirrorPicturePoint(view, mirror, { x: 1, y: 2, z: 3 });
  assert.equal(faceResult.visible, true);
  assert.ok(vclose(faceResult.reflectedPoint, { x: 1, y: 2, z: -3 }, 1e-12));
  assert.ok(faceResult.picture.x > 0 && faceResult.picture.x < 1);
  assert.ok(faceResult.picture.y > 0 && faceResult.picture.y < 1);

  // A face behind the camera (z = 8 > 5) yet in front of the mirror IS visible in the mirror!
  const behindCamFace = mirrorPicturePoint(view, mirror, { x: 0.4, y: 2, z: 8 });
  assert.equal(behindCamFace.visible, true);
  assert.ok(vclose(behindCamFace.reflectedPoint, { x: 0.4, y: 2, z: -8 }, 1e-12));

  // A point behind the mirror (z = -2) is NOT visible.
  const behindMirror = mirrorPicturePoint(view, mirror, { x: 1, y: 2, z: -2 });
  assert.equal(behindMirror.visible, false);
  assert.equal(behindMirror.reason, "behind-mirror");

  // A face whose reflection ray misses the mirror glass bounds is NOT visible.
  const outsideGlass = mirrorPicturePoint(view, mirror, { x: 8, y: 2, z: 3 });
  assert.equal(outsideGlass.visible, false);
  assert.equal(outsideGlass.reason, "outside-mirror-bounds");
});
