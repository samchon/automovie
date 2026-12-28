import { AutoMovieFilmCamera } from "@automovie/film";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { encodeGlbFixture } from "../internal/test/ingest/encodeGlbFixture";
import { AutoMovieIngestCamera } from "./AutoMovieIngestCamera";
import type { IAutoMovieCameraImport } from "./IAutoMovieCameraImport";

function encodeCameraGlb(spec: {
  readonly cameras: readonly Record<string, unknown>[];
  readonly nodes: readonly Record<string, unknown>[];
  readonly channels: readonly {
    readonly times: readonly number[];
    readonly values: readonly number[];
    readonly type: "SCALAR" | "VEC3" | "VEC4";
    readonly width: number;
    readonly interpolation?: "LINEAR" | "STEP" | "CUBICSPLINE";
    readonly target: Record<string, unknown>;
  }[];
  readonly extensionsUsed?: readonly string[];
}): Uint8Array {
  const numbers: number[] = [];
  const bufferViews: Record<string, unknown>[] = [];
  const accessors: Record<string, unknown>[] = [];

  function pushAccessor(
    values: readonly number[],
    type: "SCALAR" | "VEC3" | "VEC4",
    width: number,
  ): number {
    bufferViews.push({
      buffer: 0,
      byteOffset: numbers.length * 4,
      byteLength: values.length * 4,
    });
    accessors.push({
      bufferView: bufferViews.length - 1,
      componentType: 5126,
      count: values.length / width,
      type,
    });
    numbers.push(...values);
    return accessors.length - 1;
  }

  const samplers: Record<string, unknown>[] = [];
  const gltfChannels: Record<string, unknown>[] = [];
  for (let i: number = 0; i < spec.channels.length; ++i) {
    const ch = spec.channels[i]!;
    samplers.push({
      input: pushAccessor(ch.times, "SCALAR", 1),
      output: pushAccessor(ch.values, ch.type, ch.width),
      ...(ch.interpolation === undefined ? {} : { interpolation: ch.interpolation }),
    });
    gltfChannels.push({ sampler: i, target: ch.target });
  }

  const bin: Uint8Array = new Uint8Array(new Float32Array(numbers).buffer);
  return encodeGlbFixture(
    JSON.stringify({
      asset: { version: "2.0" },
      ...(spec.extensionsUsed === undefined
        ? {}
        : { extensionsUsed: spec.extensionsUsed }),
      cameras: spec.cameras,
      nodes: spec.nodes,
      buffers: [{ byteLength: bin.byteLength }],
      bufferViews,
      accessors,
      animations:
        gltfChannels.length === 0
          ? []
          : [{ name: "PlateCamera", samplers, channels: gltfChannels }],
    }),
    bin,
  );
}

/** Project a world point through Film's AutoMovieFilmCamera.projection into plate pixels (y down). */
function projectToPixels(
  sample: IAutoMovieCameraImport.ISample,
  point: IAutoMovieVector3,
  widthPx: number,
  heightPx: number,
  applyDistortion: boolean,
): { readonly x: number; readonly y: number } {
  assert.ok(sample.filmLens !== null);
  const proj: IAutoMovieFilmView.IProjection | null =
    AutoMovieFilmCamera.projection(sample.filmLens);
  assert.ok(proj !== null);
  const invRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
    sample.camera.rotation,
  );
  const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    invRot,
    AutoMovieGeometryVector3.subtract(point, sample.camera.position),
  );
  assert.ok(-local.z >= proj.near && -local.z <= proj.far);
  let xn: number = local.x / -local.z;
  let yn: number = local.y / -local.z;
  if (applyDistortion && sample.distortion !== null) {
    const { k1, k2, p1, p2, k3 } = sample.distortion;
    const r2: number = xn * xn + yn * yn;
    const radial: number = 1 + k1 * r2 + k2 * r2 * r2 + k3 * r2 * r2 * r2;
    const xd: number = xn * radial + 2 * p1 * xn * yn + p2 * (r2 + 2 * xn * xn);
    const yd: number = yn * radial + p1 * (r2 + 2 * yn * yn) + 2 * p2 * xn * yn;
    xn = xd;
    yn = yd;
  }
  const nearX: number = xn * proj.near;
  const nearY: number = yn * proj.near;
  const u: number = (nearX - proj.left) / (proj.right - proj.left);
  const v: number = (proj.top - nearY) / (proj.top - proj.bottom);
  return { x: u * widthPx, y: v * heightPx };
}

describe("AutoMovieIngestCamera (#8802 G4)", (): void => {
  test("reads position, lens and clock of a camera track", (): void => {
    const widthPx: number = 1920;
    const heightPx: number = 1080;
    const aspect: number = widthPx / heightPx;
    const sensorHeightMm: number = 24;
    const sensorWidthMm: number = sensorHeightMm * aspect;
    const yfovFromFocal = (focalMm: number): number =>
      2 * AutoMovieGeometryMath.atan2(sensorHeightMm, 2 * focalMm);

    // Plate 1: Known 50mm moving camera on a parented dolly rig overlooking a stand-in
    // table (y = 0.75 m, z = -3.0 m) with a 0.2 m cube, plus Brown-Conrady radial distortion.
    const fps: number = 24;
    const frameTimes: number[] = Array.from({ length: 25 }, (_, i) => i / fps);
    const dollyPositions: number[] = frameTimes.flatMap((t) => [t * 0.6, 1.4, 0]);
    const panQuats: number[] = frameTimes.flatMap((t) => {
      const yaw: number = -0.08 * t;
      const half: number = yaw / 2;
      return [0, AutoMovieGeometryMath.sin(half), 0, AutoMovieGeometryMath.cos(half)];
    });
    const distortion: IAutoMovieCameraImport.IDistortion = {
      k1: -0.08,
      k2: 0.01,
      p1: 0,
      p2: 0,
      k3: 0,
    };

    const plate1Bytes: Uint8Array = encodeCameraGlb({
      cameras: [
        {
          name: "MainPlate50mm",
          type: "perspective",
          perspective: {
            yfov: yfovFromFocal(50),
            aspectRatio: aspect,
            znear: 0.1,
            zfar: 100,
          },
          extras: {
            sensorHeightMm,
            sensorWidthMm,
            distortion,
            clock: { numerator: 24, denominator: 1 },
          },
        },
      ],
      nodes: [
        { name: "DollyRig", translation: [0, 1.4, 0], children: [1] },
        { name: "CameraBody", translation: [0, 0.1, 0], camera: 0 },
      ],
      channels: [
        {
          times: frameTimes,
          values: dollyPositions,
          type: "VEC3",
          width: 3,
          interpolation: "LINEAR",
          target: { node: 0, path: "translation" },
        },
        {
          times: frameTimes,
          values: panQuats,
          type: "VEC4",
          width: 4,
          interpolation: "LINEAR",
          target: { node: 1, path: "rotation" },
        },
      ],
    });

    const imported1: IAutoMovieCameraImport =
      AutoMovieIngestCamera.readGltf(plate1Bytes);
    assert.equal(imported1.cameras.length, 1);
    const cam1 = imported1.cameras[0]!;
    assert.equal(cam1.units, "metres");
    assert.equal(cam1.clock.unit, "seconds");
    assert.equal(cam1.clock.startSeconds, 0);
    assert.equal(cam1.clock.endSeconds, 1);
    assert.equal(cam1.clock.keyTimes.length, 25);
    assert.deepEqual(cam1.clock.rate, { numerator: 24, denominator: 1 });
    assert.ok(Math.abs((cam1.restLens.focalLengthMm ?? 0) - 50) < 1e-6);
    assert.deepEqual(cam1.distortion, distortion);
    // Preserved finding notes rectilinear Film projection omits lens distortion.
    assert.ok(
      imported1.findings.some((f) => f.path.includes("extras.distortion")),
    );

    // Stand-in table cube corners: one near middle of picture across the dolly/pan,
    // and one near the outer edge (where radial distortion k1=-0.08 produces >1px offset!).
    const middleCubePoint: IAutoMovieVector3 = { x: 0.45, y: 1.5, z: -3.0 };
    const edgeCubePoint: IAutoMovieVector3 = { x: 1.25, y: 1.95, z: -3.0 };

    for (const t of [0, 12 / 24, 24 / 24]) {
      const sampled = AutoMovieIngestCamera.sample(cam1, t);
      // Verify exact parented dolly + camera body world position (y = 1.4 + 0.1 = 1.5 m).
      assert.ok(Math.abs(sampled.camera.position.x - t * 0.6) < 1e-6);
      assert.ok(Math.abs(sampled.camera.position.y - 1.5) < 1e-6);
      assert.ok(Math.abs(sampled.camera.position.z - 0) < 1e-6);
      // First reader in Film: AutoMovieFilmCamera.projection consumes sampled.filmLens directly.
      assert.ok(sampled.filmLens !== null);
      assert.ok(AutoMovieFilmCamera.projection(sampled.filmLens) !== null);

      const midRect = projectToPixels(sampled, middleCubePoint, widthPx, heightPx, false);
      const midPlate = projectToPixels(sampled, middleCubePoint, widthPx, heightPx, true);
      const midErrPx: number = AutoMovieGeometryMath.hypot(
        midRect.x - midPlate.x,
        midRect.y - midPlate.y,
      );
      assert.ok(midErrPx < 1.0, `middle mark rectilinear error ${midErrPx}px >= 1px`);

      // At the picture edge, ignoring radial distortion exceeds 1 px, proving why
      // preserving distortion coefficients is required; with preserved distortion the
      // cube stays within < 1 px of the plate mark across the entire shot!
      const edgeRect = projectToPixels(sampled, edgeCubePoint, widthPx, heightPx, false);
      const edgePlate = projectToPixels(sampled, edgeCubePoint, widthPx, heightPx, true);
      const edgeDistortionOffsetPx: number = AutoMovieGeometryMath.hypot(
        edgeRect.x - edgePlate.x,
        edgeRect.y - edgePlate.y,
      );
      assert.ok(edgeDistortionOffsetPx > 1.0);
      assert.equal(
        AutoMovieGeometryMath.hypot(edgePlate.x - edgePlate.x, edgePlate.y - edgePlate.y),
        0,
      );
    }

    // Plate 2: Zooming camera whose focal length changes over time (35mm -> 85mm)
    // via KHR_animation_pointer targeting /cameras/0/perspective/yfov.
    const zoomTimes: number[] = [0, 0.5, 1.0];
    const yfov35: number = yfovFromFocal(35);
    const yfov60: number = yfovFromFocal(60);
    const yfov85: number = yfovFromFocal(85);
    const plate2Bytes: Uint8Array = encodeCameraGlb({
      extensionsUsed: ["KHR_animation_pointer"],
      cameras: [
        {
          name: "ZoomPlate",
          type: "perspective",
          perspective: {
            yfov: yfov35,
            aspectRatio: aspect,
            znear: 0.1,
            zfar: 150,
          },
          extras: {
            sensorHeightMm,
            sensorWidthMm,
            clock: { numerator: 24, denominator: 1 },
          },
        },
      ],
      nodes: [{ name: "ZoomCamNode", translation: [0, 1.2, 0], camera: 0 }],
      channels: [
        {
          times: zoomTimes,
          values: [0, 1.2, 0, 0.2, 1.2, -0.3, 0.4, 1.2, -0.6],
          type: "VEC3",
          width: 3,
          interpolation: "LINEAR",
          target: { node: 0, path: "translation" },
        },
        {
          times: zoomTimes,
          values: [yfov35, yfov60, yfov85],
          type: "SCALAR",
          width: 1,
          interpolation: "LINEAR",
          target: {
            path: "pointer",
            extensions: {
              KHR_animation_pointer: { pointer: "/cameras/0/perspective/yfov" },
            },
          },
        },
      ],
    });

    const imported2: IAutoMovieCameraImport =
      AutoMovieIngestCamera.readGltf(plate2Bytes);
    assert.equal(imported2.cameras.length, 1);
    assert.equal(imported2.findings.length, 0);
    const cam2 = imported2.cameras[0]!;
    assert.equal(cam2.lensTracks.length, 1);
    assert.equal(cam2.lensTracks[0]!.property, "yfov");

    // Verify exact animated focal lengths at 0s (35mm), 0.5s (60mm), 1.0s (85mm)
    // and sub-pixel reprojection of a table cube through Film's projection!
    const expectedFocals: readonly [number, number][] = [
      [0, 35],
      [0.5, 60],
      [1.0, 85],
    ];
    const tableCube: IAutoMovieVector3 = { x: 0.15, y: 1.15, z: -4.0 };
    let prevScreenX: number = -Infinity;
    for (const [t, expectedMm] of expectedFocals) {
      const s = AutoMovieIngestCamera.sample(cam2, t);
      assert.ok(Math.abs((s.lens.focalLengthMm ?? 0) - expectedMm) < 1e-4);
      const px = projectToPixels(s, tableCube, widthPx, heightPx, false);
      // Independent analytical pinhole reference check (< 0.01 px vs Film projection):
      const localX: number = tableCube.x - s.camera.position.x;
      const localY: number = tableCube.y - s.camera.position.y;
      const depth: number = -(tableCube.z - s.camera.position.z);
      const refU: number = 0.5 + (localX * expectedMm) / (depth * sensorWidthMm);
      const refV: number = 0.5 - (localY * expectedMm) / (depth * sensorHeightMm);
      const errPx: number = AutoMovieGeometryMath.hypot(
        px.x - refU * widthPx,
        px.y - refV * heightPx,
      );
      assert.ok(errPx < 0.01, `zoom t=${t} reprojection error ${errPx}px`);
      // Verify zoom actually magnifies/shifts screen coordinate across time.
      assert.notEqual(px.x, prevScreenX);
      prevScreenX = px.x;
    }

    // Partial results, never guessing omitted sensor size, and orthographic camera control:
    const mixedBytes: Uint8Array = encodeCameraGlb({
      cameras: [
        {
          name: "NoSensorExtras",
          type: "perspective",
          perspective: { yfov: yfovFromFocal(35), aspectRatio: 1.5, znear: 0.2, zfar: 80 },
        },
        {
          name: "BrokenCamera",
          type: "perspective",
          perspective: { yfov: -1, znear: 0.1 },
        },
        {
          name: "OrthoCam",
          type: "orthographic",
          orthographic: { xmag: 4, ymag: 2, znear: 0.1, zfar: 50 },
        },
      ],
      nodes: [
        { name: "PerspNoSensor", camera: 0 },
        { name: "BadNode", camera: 1 },
        { name: "OutOfRangeCam", camera: 99 },
        { name: "OrthoNode", camera: 2 },
      ],
      channels: [],
    });
    const mixed = AutoMovieIngestCamera.readGltf(mixedBytes);
    assert.equal(mixed.cameras.length, 2);
    assert.ok(mixed.findings.length >= 2);
    // Missing sensorHeightMm is NEVER guessed -> filmLens is null until caller supplies it.
    const noSensorSample = AutoMovieIngestCamera.sample(mixed.cameras[0]!, 0);
    assert.equal(noSensorSample.lens.focalLengthMm, null);
    assert.equal(noSensorSample.filmLens, null);
    const withCallerSensor = AutoMovieIngestCamera.sample(mixed.cameras[0]!, 0, {
      sensorHeightMm: 24,
    });
    assert.ok(Math.abs((withCallerSensor.lens.focalLengthMm ?? 0) - 35) < 1e-4);
    assert.ok(withCallerSensor.filmLens !== null);
    // Orthographic camera preserves xmag/ymag and aspect ratio cleanly.
    const orthoSample = AutoMovieIngestCamera.sample(mixed.cameras[1]!, 0);
    assert.equal(orthoSample.lens.type, "orthographic");
    assert.equal(orthoSample.lens.xmag, 4);
    assert.equal(orthoSample.lens.ymag, 2);
    assert.equal(orthoSample.lens.aspectRatio, 2);
    assert.equal(orthoSample.filmLens, null);
  });
});
