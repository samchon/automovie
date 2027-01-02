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

import { readGltfTakes } from "../internal/gltf/animation/readGltfTakes";
import type { IGltfStructure } from "../internal/gltf/IGltfStructure";
import { encodeGlbFixture } from "../internal/test/ingest/encodeGlbFixture";
import type { IAutoMovieGltfInspection } from "../model/IAutoMovieGltfInspection";
import { AutoMovieIngestCamera } from "./AutoMovieIngestCamera";
import type { IAutoMovieCameraImport } from "./IAutoMovieCameraImport";

interface IGlbChannelSpec {
  readonly take?: number;
  readonly times: readonly number[];
  readonly values: readonly number[];
  readonly type: "SCALAR" | "VEC3" | "VEC4";
  readonly width: number;
  readonly interpolation?: "LINEAR" | "STEP" | "CUBICSPLINE";
  readonly target: Record<string, unknown>;
  readonly sharedInputAccessor?: number;
}

function encodeCameraGlb(spec: {
  readonly cameras: readonly Record<string, unknown>[];
  readonly nodes: readonly Record<string, unknown>[];
  readonly channels: readonly IGlbChannelSpec[];
  readonly extensionsUsed?: readonly string[];
  readonly extraAccessors?: readonly {
    readonly values: readonly number[];
    readonly type: "SCALAR" | "VEC2" | "VEC3" | "VEC4";
    readonly width: number;
  }[];
}): {
  readonly bytes: Uint8Array;
  readonly accessorByteRanges: readonly (readonly [number, number])[];
} {
  const numbers: number[] = [];
  const bufferViews: Record<string, unknown>[] = [];
  const accessors: Record<string, unknown>[] = [];
  const binRanges: [number, number][] = [];

  function pushAccessor(
    values: readonly number[],
    type: "SCALAR" | "VEC2" | "VEC3" | "VEC4",
    width: number,
  ): number {
    const byteOffset: number = numbers.length * 4;
    const byteLength: number = values.length * 4;
    bufferViews.push({ buffer: 0, byteOffset, byteLength });
    accessors.push({
      bufferView: bufferViews.length - 1,
      componentType: 5126,
      count: values.length / width,
      type,
    });
    binRanges.push([byteOffset, byteOffset + byteLength]);
    numbers.push(...values);
    return accessors.length - 1;
  }

  for (const extra of spec.extraAccessors ?? [])
    pushAccessor(extra.values, extra.type, extra.width);

  const samplers: Record<string, unknown>[] = [];
  const gltfChannels: Record<string, unknown>[] = [];
  for (let i: number = 0; i < spec.channels.length; ++i) {
    const ch: IGlbChannelSpec = spec.channels[i]!;
    const input: number =
      ch.sharedInputAccessor !== undefined
        ? ch.sharedInputAccessor
        : pushAccessor(ch.times, "SCALAR", 1);
    const output: number = pushAccessor(ch.values, ch.type, ch.width);
    samplers.push({
      input,
      output,
      ...(ch.interpolation === undefined
        ? {}
        : { interpolation: ch.interpolation }),
    });
    gltfChannels.push({ sampler: i, target: ch.target });
  }

  const bin: Uint8Array = new Uint8Array(numbers.length * 4);
  const storage: DataView = new DataView(bin.buffer);
  numbers.forEach((value: number, index: number): void => storage.setFloat32(index * 4, value, true));
  const takes: Map<number, Record<string, unknown>[]> = new Map();
  for (const [index, channel] of gltfChannels.entries()) {
    const take: number = spec.channels[index]!.take ?? 0;
    const list: Record<string, unknown>[] = takes.get(take) ?? [];
    list.push(channel);
    takes.set(take, list);
  }
  const jsonText: string = JSON.stringify({
    asset: { version: "2.0" },
    ...(spec.extensionsUsed === undefined
      ? {}
      : { extensionsUsed: spec.extensionsUsed }),
    cameras: spec.cameras,
    nodes: spec.nodes,
    buffers: [{ byteLength: bin.byteLength }],
    bufferViews,
    accessors,
    animations: Array.from(takes.values(), (channels) => ({ name: "PlateCamera", samplers, channels })),
  });
  const bytes: Uint8Array = encodeGlbFixture(jsonText, bin);
  // Locate the BIN chunk payload start in the GLB container (12-byte header + JSON chunk + 8-byte BIN header).
  const view: DataView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const jsonChunkLen: number = view.getUint32(12, true);
  const binStart: number = 12 + 8 + jsonChunkLen + 8;
  return {
    bytes,
    accessorByteRanges: binRanges.map(
      ([lo, hi]): [number, number] => [binStart + lo, binStart + hi],
    ),
  };
}

/**
 * Project a world point through Film's public AutoMovieFilmCamera.frame and
 * AutoMovieFilmCamera.projection into plate pixels (y down), optionally applying
 * preserved Brown-Conrady distortion coefficients.
 */
function projectThroughFilm(
  sample: IAutoMovieCameraImport.ISample,
  point: IAutoMovieVector3,
  widthPx: number,
  heightPx: number,
  applyDistortion: boolean,
): {
  readonly x: number;
  readonly y: number;
  readonly projection: IAutoMovieFilmView.IProjection;
} {
  assert.ok(sample.filmLens !== null);
  const placed = AutoMovieFilmCamera.frame({
    type: "frame",
    parent: null,
    origin: sample.camera,
    aim: null,
    group: null,
  });
  assert.ok(placed !== null);
  const proj: IAutoMovieFilmView.IProjection | null =
    AutoMovieFilmCamera.projection(sample.filmLens);
  assert.ok(proj !== null);
  const invRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
    placed.rotation,
  );
  const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    invRot,
    AutoMovieGeometryVector3.subtract(point, placed.position),
  );
  assert.ok(-local.z >= proj.near && -local.z <= proj.far);
  let xn: number = local.x / -local.z;
  let yn: number = local.y / -local.z;
  if (applyDistortion && sample.distortion !== null) {
    const { k1, k2, p1, p2, k3 } = sample.distortion;
    const r2: number = xn * xn + yn * yn;
    const r4: number = r2 * r2;
    const radial: number = 1 + k1 * r2 + k2 * r4 + k3 * r4 * r2;
    const xd: number =
      xn * radial + 2 * p1 * xn * yn + p2 * (r2 + 2 * xn * xn);
    const yd: number =
      yn * radial + p1 * (r2 + 2 * yn * yn) + 2 * p2 * xn * yn;
    xn = xd;
    yn = yd;
  }
  const nearX: number = xn * proj.near;
  const nearY: number = yn * proj.near;
  const u: number = (nearX - proj.left) / (proj.right - proj.left);
  const v: number = (proj.top - nearY) / (proj.top - proj.bottom);
  return { x: u * widthPx, y: v * heightPx, projection: proj };
}

/** Independent analytical pinhole + optional Brown-Conrady plate reference from raw parameters. */
function analyticalPlatePixel(params: {
  readonly camPos: IAutoMovieVector3;
  readonly yawRad: number;
  readonly point: IAutoMovieVector3;
  readonly focalMm: number;
  readonly sensorWidthMm: number;
  readonly sensorHeightMm: number;
  readonly shiftXMm?: number;
  readonly shiftYMm?: number;
  readonly distortion?: IAutoMovieCameraImport.IDistortion;
  readonly widthPx: number;
  readonly heightPx: number;
}): { readonly x: number; readonly y: number } {
  const dx: number = params.point.x - params.camPos.x;
  const dy: number = params.point.y - params.camPos.y;
  const dz: number = params.point.z - params.camPos.z;
  // Camera yaw is R_y(yawRad), so world-to-camera applies R_y(-yawRad).
  const c: number = Math.cos(params.yawRad);
  const s: number = Math.sin(params.yawRad);
  const localX: number = c * dx - s * dz;
  const localY: number = dy;
  const localZ: number = s * dx + c * dz;
  let xn: number = localX / -localZ;
  let yn: number = localY / -localZ;
  if (params.distortion !== undefined) {
    const { k1, k2, p1, p2, k3 } = params.distortion;
    const r2: number = xn * xn + yn * yn;
    const r4: number = r2 * r2;
    const radial: number = 1 + k1 * r2 + k2 * r4 + k3 * r4 * r2;
    const xd: number =
      xn * radial + 2 * p1 * xn * yn + p2 * (r2 + 2 * xn * xn);
    const yd: number =
      yn * radial + p1 * (r2 + 2 * yn * yn) + 2 * p2 * xn * yn;
    xn = xd;
    yn = yd;
  }
  const shiftX: number = params.shiftXMm ?? 0;
  const shiftY: number = params.shiftYMm ?? 0;
  const u: number =
    (xn * params.focalMm - (shiftX - params.sensorWidthMm / 2)) /
    params.sensorWidthMm;
  const v: number =
    (shiftY + params.sensorHeightMm / 2 - yn * params.focalMm) /
    params.sensorHeightMm;
  return { x: u * params.widthPx, y: v * params.heightPx };
}

describe("AutoMovieIngestCamera (#8802 G4)", (): void => {
  test("reads position, lens, shift and clock and matches independent Film projection", (): void => {
    const widthPx: number = 1920;
    const heightPx: number = 1080;
    const aspect: number = widthPx / heightPx;
    const sensorHeightMm: number = 24;
    const sensorWidthMm: number = sensorHeightMm * aspect;
    const yfovFromFocal = (focalMm: number): number =>
      2 * AutoMovieGeometryMath.atan2(sensorHeightMm, 2 * focalMm);

    // Plate 1: Known 50mm moving camera on a parented dolly rig with optical shift and
    // Brown-Conrady radial + tangential distortion.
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
      p1: 0.001,
      p2: -0.0005,
      k3: 0,
    };

    const plate1 = encodeCameraGlb({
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
            shiftXMm: 1.2,
            shiftYMm: -0.8,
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
      AutoMovieIngestCamera.readGltf(plate1.bytes);
    assert.equal(imported1.cameras.length, 1);
    const cam1: IAutoMovieCameraImport.ICamera = imported1.cameras[0]!;
    assert.equal(cam1.units, "metres");
    assert.equal(cam1.clock.unit, "seconds");
    assert.equal(cam1.clock.startSeconds, 0);
    assert.equal(cam1.clock.endSeconds, 1);
    assert.equal(cam1.clock.keyTimes.length, 25);
    assert.deepEqual(cam1.clock.rate, { numerator: 24, denominator: 1 });
    assert.ok(Math.abs((cam1.restLens.focalLengthMm ?? 0) - 50) < 1e-5);
    assert.equal(cam1.restLens.shiftXMm, 1.2);
    assert.equal(cam1.restLens.shiftYMm, -0.8);
    assert.deepEqual(cam1.distortion, distortion);
    assert.ok(
      imported1.findings.some((f) => f.path.includes("extras.distortion")),
    );

    const middleCubePoint: IAutoMovieVector3 = { x: 0.45, y: 1.5, z: -3.0 };
    const edgeCubePoint: IAutoMovieVector3 = { x: 1.25, y: 1.95, z: -3.0 };

    for (const t of [0, 12 / 24, 24 / 24]) {
      const sampled = AutoMovieIngestCamera.sample(cam1, t);
      const expectedPos: IAutoMovieVector3 = { x: t * 0.6, y: 1.5, z: 0 };
      const expectedYaw: number = -0.08 * t;
      assert.ok(Math.abs(sampled.camera.position.x - expectedPos.x) < 1e-6);
      assert.ok(Math.abs(sampled.camera.position.y - expectedPos.y) < 1e-6);
      assert.ok(Math.abs(sampled.camera.position.z - expectedPos.z) < 1e-6);

      // Verify exact Film projection bounds including optical shifts (shiftXMm=1.2, shiftYMm=-0.8).
      const midRect = projectThroughFilm(
        sampled,
        middleCubePoint,
        widthPx,
        heightPx,
        false,
      );
      const expectedLeft: number = ((1.2 - sensorWidthMm / 2) / 50) * 0.1;
      const expectedRight: number = ((1.2 + sensorWidthMm / 2) / 50) * 0.1;
      const expectedBottom: number = ((-0.8 - sensorHeightMm / 2) / 50) * 0.1;
      const expectedTop: number = ((-0.8 + sensorHeightMm / 2) / 50) * 0.1;
      assert.ok(Math.abs(midRect.projection.left - expectedLeft) < 1e-6);
      assert.ok(Math.abs(midRect.projection.right - expectedRight) < 1e-6);
      assert.ok(Math.abs(midRect.projection.bottom - expectedBottom) < 1e-6);
      assert.ok(Math.abs(midRect.projection.top - expectedTop) < 1e-6);

      // Independent analytical rectilinear and distorted plate pixel references (< 0.01 px).
      const refMidRect = analyticalPlatePixel({
        camPos: expectedPos,
        yawRad: expectedYaw,
        point: middleCubePoint,
        focalMm: 50,
        sensorWidthMm,
        sensorHeightMm,
        shiftXMm: 1.2,
        shiftYMm: -0.8,
        widthPx,
        heightPx,
      });
      assert.ok(
        AutoMovieGeometryMath.hypot(
          midRect.x - refMidRect.x,
          midRect.y - refMidRect.y,
        ) < 0.01,
      );

      const midPlate = projectThroughFilm(
        sampled,
        middleCubePoint,
        widthPx,
        heightPx,
        true,
      );
      const refMidPlate = analyticalPlatePixel({
        camPos: expectedPos,
        yawRad: expectedYaw,
        point: middleCubePoint,
        focalMm: 50,
        sensorWidthMm,
        sensorHeightMm,
        shiftXMm: 1.2,
        shiftYMm: -0.8,
        distortion,
        widthPx,
        heightPx,
      });
      assert.ok(
        AutoMovieGeometryMath.hypot(
          midPlate.x - refMidPlate.x,
          midPlate.y - refMidPlate.y,
        ) < 0.01,
      );

      // Edge cube: rectilinear misses the distorted plate by > 1 px, whereas preserved
      // Brown-Conrady distortion matches the independent analytical plate within < 0.01 px.
      const edgeRect = projectThroughFilm(
        sampled,
        edgeCubePoint,
        widthPx,
        heightPx,
        false,
      );
      const edgePlate = projectThroughFilm(
        sampled,
        edgeCubePoint,
        widthPx,
        heightPx,
        true,
      );
      const refEdgePlate = analyticalPlatePixel({
        camPos: expectedPos,
        yawRad: expectedYaw,
        point: edgeCubePoint,
        focalMm: 50,
        sensorWidthMm,
        sensorHeightMm,
        shiftXMm: 1.2,
        shiftYMm: -0.8,
        distortion,
        widthPx,
        heightPx,
      });
      assert.ok(
        AutoMovieGeometryMath.hypot(
          edgeRect.x - refEdgePlate.x,
          edgeRect.y - refEdgePlate.y,
        ) > 1.0,
      );
      assert.ok(
        AutoMovieGeometryMath.hypot(
          edgePlate.x - refEdgePlate.x,
          edgePlate.y - refEdgePlate.y,
        ) < 0.01,
      );
    }

    // Plate 2: Animated yfov (35mm->85mm), animated aspectRatio (16/9->2.0),
    // animated znear/zfar, CUBICSPLINE translation, and STEP lens switch.
    const zoomTimes: number[] = [0, 0.5, 1.0];
    const yfov35: number = yfovFromFocal(35);
    const yfov60: number = yfovFromFocal(60);
    const yfov85: number = yfovFromFocal(85);
    // Cubic spline from x=0 to x=1 over [0,1] with out-tangent=0, in-tangent=0:
    // H(u) = 3u^2 - 2u^3 => at u=0.5, x = 0.5; at u=0.25, x = 3/16 - 2/64 = 0.15625.
    const cubicPos: number[] = [
      0, 0, 0, 0, 1.2, 0, 0, 0, 0,
      0, 0, 0, 1, 1.2, 0, 0, 0, 0,
    ];
    const plate2 = encodeCameraGlb({
      extensionsUsed: ["KHR_animation_pointer"],
      cameras: [
        {
          name: "ZoomAspectPlate",
          type: "perspective",
          perspective: {
            yfov: yfov35,
            aspectRatio: aspect,
            znear: 0.1,
            zfar: 150,
          },
          extras: {
            sensorHeightMm,
            clock: { numerator: 24, denominator: 1 },
          },
        },
      ],
      nodes: [{ name: "ZoomCamNode", translation: [0, 1.2, 0], camera: 0 }],
      channels: [
        {
          times: [0, 1],
          values: cubicPos,
          type: "VEC3",
          width: 3,
          interpolation: "CUBICSPLINE",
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
        {
          times: [0, 0.5, 1.0],
          values: [aspect, 2.0, 2.4],
          type: "SCALAR",
          width: 1,
          interpolation: "STEP",
          target: {
            path: "pointer",
            extensions: {
              KHR_animation_pointer: {
                pointer: "/cameras/0/perspective/aspectRatio",
              },
            },
          },
        },
        {
          times: [0, 1.0],
          values: [0.1, 0.5],
          type: "SCALAR",
          width: 1,
          interpolation: "LINEAR",
          target: {
            path: "pointer",
            extensions: {
              KHR_animation_pointer: { pointer: "/cameras/0/perspective/znear" },
            },
          },
        },
      ],
    });

    const imported2: IAutoMovieCameraImport =
      AutoMovieIngestCamera.readGltf(plate2.bytes);
    assert.equal(imported2.cameras.length, 1);
    assert.equal(imported2.findings.length, 0);
    const cam2: IAutoMovieCameraImport.ICamera = imported2.cameras[0]!;
    assert.equal(cam2.lensTracks.length, 3);

    // At t=0.25: cubic x=0.15625, STEP aspect stays at initial 16/9, znear=0.2.
    const s25 = AutoMovieIngestCamera.sample(cam2, 0.25);
    assert.ok(Math.abs(s25.camera.position.x - 0.15625) < 1e-6);
    assert.ok(Math.abs((s25.lens.aspectRatio ?? 0) - aspect) < 1e-5);
    assert.ok(Math.abs(s25.lens.znear - 0.2) < 1e-6);

    // At t=0.5: focal=60mm, STEP aspectRatio jumps to 2.0 -> sensorWidthMm=48mm and
    // Film projection aspect (right-left)/(top-bottom) MUST equal 2.0!
    const s50 = AutoMovieIngestCamera.sample(cam2, 0.5);
    assert.ok(Math.abs((s50.lens.focalLengthMm ?? 0) - 60) < 1e-4);
    assert.ok(Math.abs((s50.lens.aspectRatio ?? 0) - 2.0) < 1e-6);
    assert.ok(Math.abs((s50.lens.sensorWidthMm ?? 0) - 48) < 1e-5);
    assert.ok(s50.filmLens !== null);
    assert.ok(Math.abs(s50.filmLens.sensorWidth - 48) < 1e-5);
    const proj50 = AutoMovieFilmCamera.projection(s50.filmLens);
    assert.ok(proj50 !== null);
    const projAspect50: number =
      (proj50.right - proj50.left) / (proj50.top - proj50.bottom);
    assert.ok(Math.abs(projAspect50 - 2.0) < 1e-6);

    const tableCube: IAutoMovieVector3 = { x: 0.65, y: 1.15, z: -4.0 };
    const px50 = projectThroughFilm(s50, tableCube, widthPx, heightPx, false);
    const ref50 = analyticalPlatePixel({
      camPos: { x: 0.5, y: 1.2, z: 0 },
      yawRad: 0,
      point: tableCube,
      focalMm: 60,
      sensorWidthMm: 48,
      sensorHeightMm: 24,
      widthPx,
      heightPx,
    });
    assert.ok(
      AutoMovieGeometryMath.hypot(px50.x - ref50.x, px50.y - ref50.y) < 0.01,
    );
  });

  test("refuses non-glTF inputs and non-finite sample times, and preserves valid cameras with deduplicated findings", (): void => {
    assert.throws(() => AutoMovieIngestCamera.readGltf(new Uint8Array([1, 2, 3, 4])));
    assert.throws(() =>
      AutoMovieIngestCamera.readGltf(new TextEncoder().encode("not json")),
    );

    const yfov35: number = 2 * AutoMovieGeometryMath.atan2(24, 70);
    const mixed = encodeCameraGlb({
      extensionsUsed: ["KHR_animation_pointer"],
      cameras: [
        {
          name: "DistortedShared",
          type: "perspective",
          perspective: { yfov: yfov35, aspectRatio: 1.5, znear: 0.2, zfar: 80 },
          extras: {
            distortion: { k1: -0.05, k2: 0, p1: 0, p2: 0, k3: 0 },
            clock: { numerator: 0, denominator: 1 }, // invalid clock extra -> finding, camera preserved
          },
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
        { name: "CamNodeA", camera: 0 },
        { name: "CamNodeB", camera: 0 }, // second node referencing same distorted camera
        { name: "BadNode", camera: 1 },
        { name: "OutOfRangeCam", camera: 99 },
        { name: "OrthoNode", camera: 2 },
      ],
      channels: [
        {
          times: [0, 1],
          values: [yfov35, yfov35],
          type: "SCALAR",
          width: 1,
          target: {
            path: "pointer",
            extensions: {
              KHR_animation_pointer: {
                pointer: "/cameras/1/perspective/yfov", // points to broken camera 1
              },
            },
          },
        },
      ],
    });

    const result: IAutoMovieCameraImport = AutoMovieIngestCamera.readGltf(
      mixed.bytes,
    );
    assert.equal(result.cameras.length, 3);
    // Distortion finding for camera 0 is reported once despite two referencing nodes.
    assert.equal(
      result.findings.filter((f) => f.path === "cameras[0].extras.distortion")
        .length,
      1,
    );
    assert.ok(result.findings.some((f) => f.path === "cameras[0].extras.clock"));
    assert.ok(result.findings.some((f) => f.path === "cameras[1].perspective.yfov"));
    assert.ok(result.findings.some((f) => f.path === "nodes[3].camera"));
    assert.ok(
      result.findings.some((f) =>
        f.path.includes("KHR_animation_pointer.pointer"),
      ),
    );

    // Non-finite sample times throw cleanly.
    const cam0: IAutoMovieCameraImport.ICamera = result.cameras[0]!;
    for (const bad of [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      assert.throws(
        () => AutoMovieIngestCamera.sample(cam0, bad),
        /finite number of seconds/u,
      );
    }

    // Omitted sensorHeightMm is never guessed until caller supplies it.
    const noSensor = AutoMovieIngestCamera.sample(cam0, 0);
    assert.equal(noSensor.lens.focalLengthMm, null);
    assert.equal(noSensor.filmLens, null);
    const withCallerSensor = AutoMovieIngestCamera.sample(cam0, 0, {
      sensorHeightMm: 24,
    });
    assert.ok(Math.abs((withCallerSensor.lens.focalLengthMm ?? 0) - 35) < 1e-4);
    assert.ok(withCallerSensor.filmLens !== null);
    assert.ok(AutoMovieFilmCamera.projection(withCallerSensor.filmLens) !== null);

    // Extreme caller sensorHeightMm whose sensorWidthMm product overflows (1.5e308 * 1.5 > MAX_VALUE) yields null rather than Infinity.
    const overflowSensor = AutoMovieIngestCamera.sample(cam0, 0, {
      sensorHeightMm: 1.5e308,
    });
    assert.equal(overflowSensor.lens.sensorWidthMm, null);
    assert.equal(overflowSensor.filmLens, null);

    // Orthographic camera preserves xmag/ymag/aspectRatio with null filmLens.
    const ortho = AutoMovieIngestCamera.sample(result.cameras[2]!, 0);
    assert.equal(ortho.lens.type, "orthographic");
    assert.equal(ortho.lens.xmag, 4);
    assert.equal(ortho.lens.ymag, 2);
    assert.equal(ortho.lens.aspectRatio, 2);
    assert.equal(ortho.filmLens, null);
  });

  test("skips decoding unrelated rig animations and caches refused shared node clocks", (): void => {
    const yfov50: number = 2 * AutoMovieGeometryMath.atan2(24, 100);
    // Unrelated rig channels carry a broken non-ascending clock [1, 0].
    // When unrelated to the camera, skipping them before decoding yields 0 findings;
    // when attached as camera ancestors (positive control), decoding reports all N channels.
    const countRigFindings = (
      rigNodes: number,
      attachCameraToRigEnd: boolean,
    ): number => {
      const nodes: Record<string, unknown>[] = [];
      const channels: IGlbChannelSpec[] = [];
      for (let i: number = 0; i < rigNodes; ++i) {
        nodes.push({
          name: `Rig_${i}`,
          ...(i + 1 < rigNodes
            ? { children: [i + 1] }
            : attachCameraToRigEnd
              ? { children: [rigNodes] }
              : {}),
        });
        channels.push({
          times: [1, 0],
          values: [i, 0, 0, i + 1, 0, 0],
          type: "VEC3",
          width: 3,
          target: { node: i, path: "translation" },
        });
      }
      nodes.push({ name: "StandaloneCam", camera: 0 });
      const built = encodeCameraGlb({
        cameras: [
          {
            name: "Cam",
            type: "perspective",
            perspective: { yfov: yfov50, aspectRatio: 1.5, znear: 0.1, zfar: 50 },
          },
        ],
        nodes,
        channels,
      });
      const imported: IAutoMovieCameraImport = AutoMovieIngestCamera.readGltf(
        built.bytes,
      );
      assert.equal(imported.cameras.length, 1);
      return imported.findings.length;
    };

    assert.equal(countRigFindings(8, false), 0);
    assert.equal(countRigFindings(16, false), 0);
    assert.equal(countRigFindings(8, true), 8);

    // Shared broken clock accessor across 4 vs 8 channels is read once via cached refusal in readGltfTakes.
    const measureSharedBrokenClockReads = (channelCount: number): {
      readonly accessorReads: number;
      readonly findings: number;
    } => {
      const clockBytes: Uint8Array = new Uint8Array(new Float32Array([1, 0]).buffer);
      const valBytes: Uint8Array = new Uint8Array(new Float32Array([0, 0, 0, 1, 0, 0]).buffer);
      const payload: Uint8Array = new Uint8Array(clockBytes.length + valBytes.length);
      payload.set(clockBytes, 0);
      payload.set(valBytes, clockBytes.length);
      const rawAccessors: unknown[] = [
        { bufferView: 0, componentType: 5126, count: 2, type: "SCALAR" },
        { bufferView: 1, componentType: 5126, count: 2, type: "VEC3" },
      ];
      let accessorReads: number = 0;
      const watchedAccessors: unknown[] = new Proxy(rawAccessors, {
        get(target: unknown[], prop: string | symbol): unknown {
          if (prop === "0") ++accessorReads;
          return Reflect.get(target, prop, target);
        },
      });
      const structure = {
        nodes: Array.from({ length: channelCount }, (_: unknown, i: number): object => ({ name: `N${i}` })),
        meshes: [],
        animations: [
          {
            name: "BrokenSharedClock",
            samplers: [{ input: 0, output: 1, interpolation: "LINEAR" }],
            channels: Array.from({ length: channelCount }, (_: unknown, i: number): object => ({
              sampler: 0,
              target: { node: i, path: "translation" },
            })),
          },
        ],
        source: {
          accessors: watchedAccessors,
          bufferViews: [
            { buffer: 0, byteOffset: 0, byteLength: clockBytes.length },
            { buffer: 0, byteOffset: clockBytes.length, byteLength: valBytes.length },
          ],
          payloads: [payload],
        },
      } as unknown as IGltfStructure;
      const findings: IAutoMovieGltfInspection.IFinding[] = [];
      readGltfTakes(structure, findings);
      return { accessorReads, findings: findings.length };
    };

    const broken4 = measureSharedBrokenClockReads(4);
    const broken8 = measureSharedBrokenClockReads(8);
    // One decode reads accessors[0] at most twice (metadata + decode) regardless of N=4 vs 2N=8 channels;
    // an uncached path scales linearly to 4x / 8x as many reads.
    assert.ok(broken4.accessorReads > 0 && broken4.accessorReads <= 2, `broken4=${broken4.accessorReads}`);
    assert.equal(broken8.accessorReads, broken4.accessorReads);
    assert.equal(broken4.findings, 4);
    assert.equal(broken8.findings, 8);
  });

  test("owns sample data and isolates shared camera records and ancestor tracks across nodes", (): void => {
    const yfov: number = 2 * AutoMovieGeometryMath.atan2(24, 100);
    const built = encodeCameraGlb({
      extensionsUsed: ["KHR_animation_pointer"],
      extraAccessors: [{ values: [0, 1], type: "SCALAR", width: 1 }],
      cameras: [
        {
          name: "Shared",
          type: "perspective",
          perspective: { yfov, aspectRatio: 1.5, znear: 0.1, zfar: 50 },
          extras: {
            sensorHeightMm: 24,
            distortion: { k1: -0.05, k2: 0.01, p1: 0.002, p2: 0.003, k3: 0.004 },
            clock: { numerator: 24, denominator: 1 },
          },
        },
      ],
      nodes: [
        { name: "Root", children: [1] },
        { name: "Mid", children: [2, 3] },
        { name: "CamA", camera: 0 },
        { name: "CamB", camera: 0 },
      ],
      channels: [
        {
          times: [0, 1],
          sharedInputAccessor: 0,
          values: [0, 0, 0, 1, 0, 0],
          type: "VEC3",
          width: 3,
          target: { node: 0, path: "translation" },
        },
        {
          times: [0, 1],
          sharedInputAccessor: 0,
          values: [0, 0, 0, 1, 0, 0],
          type: "VEC3",
          width: 3,
          target: { node: 1, path: "translation" },
        },
        {
          times: [0, 1],
          values: [yfov, 2 * AutoMovieGeometryMath.atan2(24, 50)],
          type: "SCALAR",
          width: 1,
          target: {
            path: "pointer",
            extensions: {
              KHR_animation_pointer: {
                pointer: "/cameras/0/perspective/yfov",
              },
            },
          },
        },
      ],
    });
    const imported: IAutoMovieCameraImport = AutoMovieIngestCamera.readGltf(
      built.bytes,
    );
    assert.equal(imported.cameras.length, 2);
    const [a, b] = imported.cameras;
    assert.ok(a !== undefined);
    assert.ok(b !== undefined);
    // Nested readonly records and mutable clock data are owned per camera.
    assert.notEqual(a.restLens, b.restLens);
    assert.notEqual(a.distortion, b.distortion);
    assert.notEqual(a.clock.rate, b.clock.rate);
    assert.notEqual(a.clock.keyTimes, b.clock.keyTimes);
    assert.notEqual(a.lensTracks[0], b.lensTracks[0]);
    assert.notEqual(a.lensTracks[0]!.times, b.lensTracks[0]!.times);
    assert.notEqual(a.lensTracks[0]!.values, b.lensTracks[0]!.values);
    // Intra-camera clock sharing is preserved while siblings own separate tracks.
    assert.equal(a.poseTracks.length, 2);
    assert.equal(b.poseTracks.length, 2);
    assert.equal(a.poseTracks[0]!.times, a.poseTracks[1]!.times);
    assert.equal(b.poseTracks[0]!.times, b.poseTracks[1]!.times);
    assert.notEqual(a.poseTracks[0], b.poseTracks[0]);
    assert.notEqual(a.poseTracks[0]!.times, b.poseTracks[0]!.times);
    assert.notEqual(a.poseTracks[0]!.values, b.poseTracks[0]!.values);
    assert.notEqual(a.poseTracks[0]!.channel, b.poseTracks[0]!.channel);

    // Mutating one camera's lens clock, rate, lens, distortion and tracks leaves the sibling's sample intact.
    const yfov2: number = 2 * AutoMovieGeometryMath.atan2(24, 50);
    const lensMid: number = (yfov + yfov2) / 2;
    const baselineB: IAutoMovieCameraImport.ISample = AutoMovieIngestCamera.sample(b, 0.5);
    assert.ok(Math.abs(baselineB.camera.position.x - 1) < 1e-6);
    assert.ok(Math.abs((baselineB.lens.yfov ?? 0) - lensMid) < 1e-5);
    Object.assign(a.restLens, { focalLengthMm: 1 });
    Object.assign(a.distortion!, { k1: 9 });
    Object.assign(a.clock.rate!, { numerator: 99 });
    (a.clock.keyTimes as number[])[0] = 99;
    (a.lensTracks[0]!.times as number[])[0] = 99;
    (a.lensTracks[0]!.values as number[])[0] = 9;
    assert.deepEqual(AutoMovieIngestCamera.sample(b, 0.5), baselineB);
    assert.equal(b.restLens.focalLengthMm, 50);
    assert.equal(b.distortion!.k1, -0.05);
    assert.equal(b.clock.rate!.numerator, 24);
    assert.equal(b.clock.keyTimes[0], 0);
    assert.equal(b.lensTracks[0]!.times[0], 0);
    assert.equal(b.lensTracks[0]!.values[0], Math.fround(yfov));
    (a.lensTracks[0]!.times as number[])[0] = 0;
    (a.lensTracks[0]!.values as number[])[0] = yfov;

    // Value, time and channel edits on a shared ancestor track affect only its own camera.
    const originalValues: number[] = [...a.poseTracks[0]!.values];
    const originalTimes: number[] = [...a.poseTracks[0]!.times];
    a.poseTracks[0]!.values[0] = 10;
    assert.ok(Math.abs(AutoMovieIngestCamera.sample(a, 0.5).camera.position.x - 6) < 1e-6);
    assert.ok(Math.abs(AutoMovieIngestCamera.sample(b, 0.5).camera.position.x - 1) < 1e-6);
    a.poseTracks[0]!.values[0] = originalValues[0]!;
    a.poseTracks[0]!.times[1] = 2;
    assert.ok(Math.abs(AutoMovieIngestCamera.sample(a, 0.5).camera.position.x - 0.5) < 1e-6);
    assert.ok(Math.abs(AutoMovieIngestCamera.sample(b, 0.5).camera.position.x - 1) < 1e-6);
    a.poseTracks[0]!.times[1] = originalTimes[1]!;
    const originalNode: string = a.poseTracks[0]!.channel.kind === "node"
      ? a.poseTracks[0]!.channel.node
      : "";
    if (a.poseTracks[0]!.channel.kind === "node")
      (a.poseTracks[0]!.channel as { node: string }).node = "node_99";
    assert.ok(Math.abs(AutoMovieIngestCamera.sample(a, 0.5).camera.position.x - 0.5) < 1e-6);
    assert.ok(Math.abs(AutoMovieIngestCamera.sample(b, 0.5).camera.position.x - 1) < 1e-6);
    if (a.poseTracks[0]!.channel.kind === "node")
      (a.poseTracks[0]!.channel as { node: string }).node = originalNode;

    // Sample results own their distortion, lens and pose storage.
    const sampleA: IAutoMovieCameraImport.ISample = AutoMovieIngestCamera.sample(a, 0.5);
    assert.notEqual(sampleA.distortion, a.distortion);
    Object.assign(sampleA.distortion!, { k1: 77 });
    Object.assign(sampleA.lens, { yfov: 77 });
    Object.assign(sampleA.camera.position, { x: 77 });
    const sampleAgain: IAutoMovieCameraImport.ISample = AutoMovieIngestCamera.sample(a, 0.5);
    assert.equal(a.distortion!.k1, 9);
    assert.equal(sampleAgain.distortion!.k1, 9);
    assert.ok(Math.abs((sampleAgain.lens.yfov ?? 0) - lensMid) < 1e-5);
    assert.ok(Math.abs(sampleAgain.camera.position.x - 1) < 1e-6);
  });

  function sharedLensInput(values: readonly number[]): IAutoMovieCameraImport {
    const built = encodeCameraGlb({
      extensionsUsed: ["KHR_animation_pointer"],
      extraAccessors: [{ values: [0, 1], type: "SCALAR", width: 1 }],
      cameras: [
        {
          name: "CamA",
          type: "perspective",
          perspective: { yfov: 1, aspectRatio: 1.5, znear: 0.1, zfar: 50 },
          extras: { distortion: { k1: -0.05, k2: 0, p1: 0, p2: 0, k3: 0 } },
        },
        {
          name: "CamB",
          type: "perspective",
          perspective: { yfov: 2, aspectRatio: 1.5, znear: 0.1, zfar: 50 },
          extras: { distortion: { k1: 0.05, k2: 0, p1: 0, p2: 0, k3: 0 } },
        },
      ],
      nodes: [
        { name: "NodeA", camera: 0 },
        { name: "NodeB", camera: 1 },
      ],
      channels: [
        {
          times: [0, 1],
          sharedInputAccessor: 0,
          values: [1, 2],
          type: "SCALAR",
          width: 1,
          target: {
            path: "pointer",
            extensions: {
              KHR_animation_pointer: {
                pointer: "/cameras/0/perspective/yfov",
              },
            },
          },
        },
        {
          times: [0, 1],
          sharedInputAccessor: 0,
          values,
          type: "SCALAR",
          width: 1,
          target: {
            path: "pointer",
            extensions: {
              KHR_animation_pointer: {
                pointer: "/cameras/1/perspective/yfov",
              },
            },
          },
        },
      ],
    });
    return AutoMovieIngestCamera.readGltf(built.bytes);
  }

  test("rejects a four-radian lens key without losing the other camera on the shared clock", () => {
    const imported = sharedLensInput([2, 4]);
    assert.deepEqual(imported.findings.map(({ path }) => path), [
      "animations[0].samplers[1].output", "cameras[0].extras.distortion", "cameras[1].extras.distortion",
    ]);
    assert.deepEqual(imported.cameras.map((camera) => camera.lensTracks.length), [1, 0]);
    assert.equal(AutoMovieIngestCamera.sample(imported.cameras[0]!, 0.25).lens.yfov, 1.25);
    assert.equal(AutoMovieIngestCamera.sample(imported.cameras[1]!, 0.25).lens.yfov, 2);
  });

  test("isolates lens clocks shared through one sampler input across camera indices", (): void => {
    // Both endpoints lie below pi. One quarter of the half-radian sweep gives exactly 2.5.
    const imported = sharedLensInput([2.375, 2.875]);
    assert.deepEqual(
      imported.findings.map(({ path }) => path),
      ["cameras[0].extras.distortion", "cameras[1].extras.distortion"],
    );
    const [a, b] = imported.cameras;
    assert.ok(a !== undefined);
    assert.ok(b !== undefined);
    assert.notEqual(a.lensTracks[0]!.times, b.lensTracks[0]!.times);
    assert.equal(AutoMovieIngestCamera.sample(b, 0.25).lens.yfov, 2.5);
    const bBefore: IAutoMovieCameraImport.ISample = AutoMovieIngestCamera.sample(b, 0.25);
    (a.lensTracks[0]!.times as number[])[1] = 2;
    (a.lensTracks[0]!.values as number[])[1] = 4;
    assert.equal(AutoMovieIngestCamera.sample(a, 0.25).lens.yfov, 1.375);
    assert.deepEqual(AutoMovieIngestCamera.sample(b, 0.25), bBefore);
    assert.deepEqual(
      imported.findings.map(({ path }) => path),
      ["cameras[0].extras.distortion", "cameras[1].extras.distortion"],
    );
  });

  test("samples imported cameras at exact source times, clamping outside the source span", (): void => {
    const yfov: number = 1;
    const built = encodeCameraGlb({
      extensionsUsed: ["KHR_animation_pointer"],
      cameras: [
        {
          name: "Timed",
          type: "perspective",
          perspective: { yfov, aspectRatio: 1.5, znear: 0.1, zfar: 50 },
          extras: { sensorHeightMm: 24, clock: { numerator: 24, denominator: 1 } },
        },
      ],
      nodes: [{ name: "Cam", camera: 0 }],
      channels: [
        {
          times: [0, 2],
          values: [0, 0, 0, 2, 0, 0],
          type: "VEC3",
          width: 3,
          target: { node: 0, path: "translation" },
        },
        {
          times: [0, 1],
          values: [
            0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0,
          ],
          type: "VEC4",
          width: 4,
          interpolation: "CUBICSPLINE",
          target: { node: 0, path: "rotation" },
        },
        {
          times: [0, 1],
          values: [1, 2],
          type: "SCALAR",
          width: 1,
          target: {
            path: "pointer",
            extensions: {
              KHR_animation_pointer: {
                pointer: "/cameras/0/perspective/yfov",
              },
            },
          },
        },
      ],
    });
    const cam: IAutoMovieCameraImport.ICamera = AutoMovieIngestCamera.readGltf(
      built.bytes,
    ).cameras[0]!;
    assert.deepEqual(cam.clock.keyTimes, [0, 1, 2]);
    assert.equal(cam.clock.startSeconds, 0);
    assert.equal(cam.clock.endSeconds, 2);
    for (const [seconds, x, rotationZ, lensYfov] of [
      [0.25, 0.25, null, 1.25],
      [0.5, 0.5, Math.SQRT1_2, 1.5],
      [1.5, 1.5, null, 2],
      [-1, 0, null, 1],
      [3, 2, null, 2],
    ] as const) {
      const sampled: IAutoMovieCameraImport.ISample = AutoMovieIngestCamera.sample(
        cam,
        seconds,
      );
      assert.equal(sampled.seconds, seconds);
      assert.equal(sampled.camera.position.x, x);
      assert.equal(sampled.lens.yfov, lensYfov);
      if (rotationZ !== null) {
        assert.ok(Math.abs(Math.abs(sampled.camera.rotation.z) - rotationZ) < 1e-12);
        assert.ok(Math.abs(Math.abs(sampled.camera.rotation.w) - rotationZ) < 1e-12);
      }
    }
    // Non-midpoint cubic value distinguishes Hermite interpolation from step and linear.
    const quarter: IAutoMovieCameraImport.ISample = AutoMovieIngestCamera.sample(cam, 0.25);
    const h00: number = 2 * 0.25 ** 3 - 3 * 0.25 ** 2 + 1;
    const h01: number = -2 * 0.25 ** 3 + 3 * 0.25 ** 2;
    const length: number = Math.hypot(h00, h01);
    assert.ok(Math.abs(Math.abs(quarter.camera.rotation.z) - h01 / length) < 1e-12);
    assert.ok(Math.abs(Math.abs(quarter.camera.rotation.w) - h00 / length) < 1e-12);
    assert.notEqual(quarter.camera.rotation.z, 0);
  });
});

describe("camera animation admission and world axes", (): void => {
  const lens = { type: "perspective", perspective: { yfov: 1, znear: 0.1, aspectRatio: 1.5 } };
  const move: IGlbChannelSpec = {
    target: { node: 0, path: "translation" }, times: [0, 1],
    type: "VEC3", width: 3, values: [0, 0, 0, 2, 0, 0],
  };
  function pointer(path: string): Record<string, unknown> {
    return { path: "pointer", extensions: { KHR_animation_pointer: { pointer: path } } };
  }
  function zoom(path: string): IGlbChannelSpec {
    return { target: pointer(path), times: [0, 1], values: [1, 2], type: "SCALAR", width: 1 };
  }
  const yfov: string = "/cameras/0/perspective/yfov";
  function read(channels: IGlbChannelSpec[], nodes: Record<string, unknown>[] = [{ camera: 0 }]): IAutoMovieCameraImport {
    if (channels.length === 0)
      return AutoMovieIngestCamera.readGltf(new TextEncoder().encode(JSON.stringify({
        asset: { version: "2.0" }, cameras: [lens], nodes,
      })));
    return AutoMovieIngestCamera.readGltf(encodeCameraGlb({
      cameras: [lens], nodes, channels, extensionsUsed: ["KHR_animation_pointer"],
    }).bytes);
  }

  test("refuses a vector clock and scalar translations even when flattened lengths match", (): void => {
    const result = AutoMovieIngestCamera.readGltf(encodeCameraGlb({
      cameras: [lens], nodes: [{ camera: 0 }],
      extraAccessors: [{ type: "VEC2", width: 2, values: [0, 1] }],
      channels: [
        { ...move, sharedInputAccessor: 0 },
        { ...move, type: "SCALAR", width: 1 },
        move,
      ],
    }).bytes);
    assert.deepEqual(result.findings.map(({ path }) => path), [
      "animations[0].samplers[0].input", "animations[0].samplers[1].output",
    ]);
    assert.equal(result.cameras[0]!.poseTracks.length, 1);
    assert.equal(AutoMovieIngestCamera.sample(result.cameras[0]!, 0.5).camera.position.x, 1);
  });

  test("admits node pointers once and locates mixed malformed pose and lens channels in source order", (): void => {
    const result: IAutoMovieCameraImport = read([
      { ...move, target: pointer("/nodes/0/translation") },
      move,
      zoom("/cameras/0/perspective/xmag"),
      { ...move, target: { node: 0, path: "scale" }, values: [1, 1, 1, 1, NaN, 1] },
      zoom("/cameras/0/perspective/zfar"),
      { ...zoom(yfov), target: { ...pointer(yfov), node: 0 } },
      { ...zoom(yfov), target: { path: "pointer" } },
      zoom("/cameras/00/perspective/yfov"),
      { ...zoom(yfov), values: [1, Infinity] },
      zoom(yfov), zoom(yfov),
    ]);
    const at: string = "animations[0].channels";
    const suffix: string = ".target.extensions.KHR_animation_pointer.pointer";
    assert.deepEqual(result.findings.map(({ path }) => path), [
      at + "[1]", at + "[2]" + suffix, "animations[0].samplers[3].output",
      at + "[4]" + suffix, at + "[5].target", at + "[6].target.extensions",
      at + "[7]" + suffix, "animations[0].samplers[8].output", at + "[10]",
    ]);
    const camera: IAutoMovieCameraImport.ICamera = result.cameras[0]!;
    assert.deepEqual([camera.poseTracks.length, camera.lensTracks.length], [1, 1]);
    const sample = AutoMovieIngestCamera.sample(camera, 0.25);
    assert.deepEqual(sample.camera.position, { x: 0.5, y: 0, z: 0 });
    assert.equal(sample.lens.yfov, 1.25);
  });

  test("retains the first affecting take per camera and excludes foreign clock knots", (): void => {
    const result = read([
      move, { ...zoom(yfov), sharedInputAccessor: 0 },
      { ...move, take: 1, times: [0, 9], values: [10, 0, 0, 28, 0, 0] },
      { ...zoom(yfov), take: 1, times: [0, 9], values: [2, 3] },
    ]);
    assert.deepEqual(result.findings.map(({ path }) => path), ["animations[1]"]);
    assert.match(result.findings[0]!.reason, /animations\[0\]/u);
    const camera = result.cameras[0]!;
    assert.deepEqual(camera.clock.keyTimes, [0, 1]);
    assert.equal(camera.poseTracks[0]!.times, camera.lensTracks[0]!.times);
    for (const t of [9, 0, 0.25, 1, 0.25]) {
      const sample = AutoMovieIngestCamera.sample(camera, t);
      assert.equal(sample.camera.position.x, t >= 1 ? 2 : 2 * t);
      assert.equal(sample.lens.yfov, t >= 1 ? 2 : 1 + t);
    }
  });

  test.each([8, 16])("shares valid clocks and reports every refused lens at %i uses", (n: number): void => {
    const channels: IGlbChannelSpec[] = [move, { ...zoom(yfov), sharedInputAccessor: 0 }];
    for (let i: number = 0; i < n; ++i)
      channels.push({ ...zoom("/cameras/0/perspective/znear"), times: [1, 0],
        ...(i === 0 ? {} : { sharedInputAccessor: 3 }) });
    const result = read(channels);
    assert.deepEqual(result.findings.map(({ path }) => path),
      Array.from({ length: n }, (_, i: number) => `animations[0].samplers[${i + 2}].input`));
    const camera = result.cameras[0]!;
    assert.equal(camera.poseTracks[0]!.times, camera.lensTracks[0]!.times);
    assert.deepEqual(camera.clock.keyTimes, [0, 1]);
    assert.equal(AutoMovieIngestCamera.sample(camera, 0.5).lens.yfov, 1.5);
  });

  test.each([8, 16])("isolates disjoint and shared camera clocks across %i owners", (count: number): void => {
    for (const shared of [false, true]) {
      const nodes: Record<string, unknown>[] = Array.from({ length: count }, () => ({ camera: 0 }));
      const channels: IGlbChannelSpec[] = [];
      if (shared) {
        nodes.unshift({ children: Array.from({ length: count }, (_, i) => i + 1) });
        channels.push(move);
      } else {
        for (let i: number = 0; i < count; ++i)
          channels.push({ ...move, target: { node: i, path: "translation" },
            values: [0, 0, 0, 2 * (i + 1), 0, 0], ...(i === 0 ? {} : { sharedInputAccessor: 0 }) });
      }
      channels.push({ ...zoom(yfov), sharedInputAccessor: 0 });
      const fixture = encodeCameraGlb({
        cameras: [lens], nodes, channels, extensionsUsed: ["KHR_animation_pointer"],
      });
      const result = AutoMovieIngestCamera.readGltf(fixture.bytes);
      assert.deepEqual(result.findings, []);
      assert.equal(result.cameras.length, count);
      const clocks = new Set<readonly number[]>();
      for (const [i, camera] of result.cameras.entries()) {
        assert.equal(camera.poseTracks.length, 1);
        assert.equal(camera.lensTracks.length, 1);
        const pose = camera.poseTracks[0]!;
        assert.equal(pose.times, camera.lensTracks[0]!.times);
        clocks.add(pose.times);
        const sample = AutoMovieIngestCamera.sample(camera, 0.5);
        assert.equal(sample.camera.position.x, shared ? 1 : i + 1);
        assert.equal(sample.lens.yfov, 1.5);
        pose.times[1] = 3;
        pose.values[3] = 99;
      }
      assert.equal(clocks.size, count);
      const fresh = AutoMovieIngestCamera.readGltf(fixture.bytes);
      assert.deepEqual(fresh.cameras[0]!.poseTracks[0]!.times, [0, 1]);
      assert.equal(AutoMovieIngestCamera.sample(fresh.cameras[0]!, 0.5).camera.position.x, 1);
    }
  });

  test("composes noncommuting scales, preserves paired reflections and refuses unrepresentable views", (): void => {
    const quarter = [0, 0, Math.SQRT1_2, Math.SQRT1_2];
    const camera = read([], [
      { scale: [2, 1, 1], children: [1] },
      { rotation: quarter, children: [2] },
      { camera: 0, translation: [1, 0, 0] },
    ]).cameras[0]!;
    const sample = AutoMovieIngestCamera.sample(camera, 0);
    // The offset first turns onto Y. Scaling X leaves the unit height unchanged.
    assert.ok(Math.abs(sample.camera.position.x) < 1e-12);
    assert.ok(Math.abs(sample.camera.position.y - 1) < 1e-12);
    const turned = read([], [{ camera: 0, scale: [-1, -1, 1] }]).cameras[0]!;
    assert.equal(Math.abs(AutoMovieIngestCamera.sample(turned, 0).camera.rotation.z), 1);
    for (const scale of [[-1, 1, 1], [1, 0, 1]]) {
      const invalid = read([], [{ camera: 0, scale }]).cameras[0]!;
      assert.throws(() => AutoMovieIngestCamera.sample(invalid, 0), RangeError);
    }
    const sheared = read([], [{ scale: [2, 1, 1], children: [1] },
      { camera: 0, rotation: [0, 0, 0.6, 0.8] }]).cameras[0]!;
    assert.throws(() => AutoMovieIngestCamera.sample(sheared, 0), /sheared/u);
    const overflow = read([], [{ scale: [1e200, 1, 1], children: [1] },
      { camera: 0, translation: [1e200, 0, 0] }]).cameras[0]!;
    assert.throws(() => AutoMovieIngestCamera.sample(overflow, 0), RangeError);
  });

  test("keeps a valid lens sibling after bad shapes, a zero perspective near and a nonfinite tangent", (): void => {
    const near = zoom("/cameras/0/perspective/znear");
    const result = read([
      { ...near, values: [1, 0] },
      { ...near, type: "VEC3", width: 3, values: [1, 2, 3, 4, 5, 6] },
      { ...near, interpolation: "CUBICSPLINE", values: [0, 1, 2, 0, 2, NaN] },
      { ...near, interpolation: "CUBICSPLINE", values: [0, 1, -8, 8, 1, 0] },
    ]);
    assert.deepEqual(result.findings.map(({ path }) => path),
      [0, 1, 2].map((i) => `animations[0].samplers[${i}].output`));
    const camera = result.cameras[0]!;
    assert.equal(camera.lensTracks.length, 1);
    assert.equal(AutoMovieIngestCamera.sample(camera, 1).lens.znear, 1);
    // At half a second the two rates contribute -1 each to the unit baseline.
    assert.throws(() => AutoMovieIngestCamera.sample(camera, 0.5), /sampled camera znear/u);
    assert.equal(AutoMovieIngestCamera.sample(camera, 0).lens.znear, 1);
  });

  test("rejects direct and inherited raw shear without dropping a paired reflection or a sibling", (): void => {
    const shear = [1, 0, 0, 0, 0.5, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const turned = [-1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 2, 3, 4, 1];
    const nodes = [
      { camera: 0, matrix: shear }, { children: [2], matrix: shear },
      { camera: 0 }, { camera: 0, matrix: turned }, { camera: 0, translation: [5, 6, 7] },
    ];
    for (const xy of [0.5, 0, 0.5]) {
      shear[4] = xy;
      const result = read([], nodes);
      assert.deepEqual(result.findings.map(({ path }) => path), xy === 0 ? [] : [
        "nodes[0].matrix", "nodes[1].matrix", "nodes[0].camera", "nodes[2].camera",
      ]);
      if (xy !== 0) {
        assert.match(result.findings[2]!.reason, /nodes\[0\]\.matrix/u);
        assert.match(result.findings[3]!.reason, /nodes\[1\]\.matrix/u);
      }
      assert.deepEqual(result.cameras.map(({ nodeId }) => nodeId),
        xy === 0 ? ["node_0", "node_2", "node_3", "node_4"] : ["node_3", "node_4"]);
      const rotated = AutoMovieIngestCamera.sample(result.cameras.at(-2)!, 0).camera;
      assert.deepEqual(rotated.position, { x: 2, y: 3, z: 4 });
      assert.equal(Math.abs(rotated.rotation.z), 1);
      assert.deepEqual(AutoMovieIngestCamera.sample(result.cameras.at(-1)!, 0).camera.position,
        { x: 5, y: 6, z: 7 });
    }
  });

  test("reports unrepresentable optional perspective dimensions and refuses invalid orthographic ratios", (): void => {
    const cameras = [
      { ...lens, extras: { sensorHeightMm: 1.5e308 } },
      { ...lens, perspective: { yfov: 1, znear: 1 }, extras: { sensorWidthMm: 1e300, sensorHeightMm: 1e-300 } },
      { ...lens, perspective: { yfov: 1e-300, znear: 1 }, extras: { sensorHeightMm: 1e100 } },
      ...[[1e300, 1e-300], [1e-300, 1e300], [2, 1]].map(([xmag, ymag]) => ({
        type: "orthographic", orthographic: { xmag, ymag, znear: 0, zfar: 10 },
      })),
    ];
    const result = AutoMovieIngestCamera.readGltf(new TextEncoder().encode(JSON.stringify({
      asset: { version: "2.0" }, cameras, nodes: cameras.map((_, camera) => ({ camera })),
    })));
    assert.deepEqual(result.findings.map(({ path }) => path), [
      "cameras[0].perspective", "cameras[1].perspective", "cameras[2].perspective",
      "cameras[3].orthographic", "cameras[4].orthographic",
    ]);
    assert.deepEqual(result.cameras.map(({ nodeId }) => nodeId), ["node_0", "node_1", "node_2", "node_5"]);
    assert.equal(result.cameras[0]!.restLens.sensorWidthMm, null);
    assert.equal(result.cameras[1]!.restLens.aspectRatio, null);
    assert.equal(result.cameras[2]!.restLens.focalLengthMm, null);
    assert.equal(result.cameras[3]!.restLens.aspectRatio, 2);
    for (const camera of result.cameras)
      for (const current of [camera.restLens, AutoMovieIngestCamera.sample(camera, 0).lens])
        for (const value of Object.values(current))
          if (typeof value === "number") assert.ok(Number.isFinite(value));
  });

  test("rejects animated aspect overflow and underflow without retaining an earlier sample", (): void => {
    for (const [ymag, last] of [[1e-300, 1e10], [1e300, 1e-30]] as const) {
      const result = AutoMovieIngestCamera.readGltf(encodeCameraGlb({
        extensionsUsed: ["KHR_animation_pointer"],
        cameras: [{ type: "orthographic", orthographic: { znear: 0, zfar: 10, xmag: 1, ymag } }],
        nodes: [{ camera: 0 }],
        channels: [{ ...zoom("/cameras/0/orthographic/xmag"), values: [1, last], interpolation: "STEP" }],
      }).bytes);
      assert.deepEqual(result.findings, []);
      const camera = result.cameras[0]!;
      for (const t of [1, 1 - Number.EPSILON / 2, 0, 1, 0]) {
        if (t === 1) assert.throws(() => AutoMovieIngestCamera.sample(camera, t), /orthographic aspect ratio/u);
        else assert.equal(AutoMovieIngestCamera.sample(camera, t).lens.aspectRatio, 1 / ymag);
      }
    }
  });

  test("keeps orthographic zero near and rejects a sampled plane crossing", (): void => {
    const result = AutoMovieIngestCamera.readGltf(encodeCameraGlb({
      extensionsUsed: ["KHR_animation_pointer"],
      cameras: [{ type: "orthographic", orthographic: { znear: 1, zfar: 10, xmag: 2, ymag: 1 } }],
      nodes: [{ camera: 0 }],
      channels: [{ ...zoom("/cameras/0/orthographic/znear"), times: [0, 1, 2], values: [1, 0, 10] }],
    }).bytes);
    assert.deepEqual(result.findings, []);
    const camera = result.cameras[0]!;
    assert.equal(AutoMovieIngestCamera.sample(camera, 1).lens.znear, 0);
    assert.throws(() => AutoMovieIngestCamera.sample(camera, 2), /far plane/u);
    assert.equal(AutoMovieIngestCamera.sample(camera, 0).lens.znear, 1);
  });
});
