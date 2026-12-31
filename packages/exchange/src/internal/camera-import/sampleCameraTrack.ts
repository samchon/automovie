import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieCameraImport } from "../../motion/IAutoMovieCameraImport";

/**
 * Evaluate an imported camera's world-space pose (metres, Y-up, -Z view axis),
 * animated lens parameters and Film-compatible `IAutoMovieFilmView["lens"]` at
 * an exact source time in seconds without resampling the source clock (#8802).
 *
 * @reference Khronos glTF 2.0 specification, Appendix C "Spline Interpolation".
 */
export function sampleCameraTrack(
  camera: IAutoMovieCameraImport.ICamera,
  seconds: number,
  options: IAutoMovieCameraImport.ISampleOptions = {},
): IAutoMovieCameraImport.ISample {
  if (seconds > -Infinity && seconds < Infinity) {
    // Finite sample time accepted.
  } else {
    throw new RangeError(
      "Camera sample time must be a finite number of seconds.",
    );
  }
  const poseByKey: Map<string, IAutoMovieTrack> | null =
    camera.poseTracks.length === 0 ? null : new Map();
  if (poseByKey !== null) {
    for (const track of camera.poseTracks) {
      if (track.channel.kind !== "node") continue;
      poseByKey.set(`${track.channel.node}:${track.channel.path}`, track);
    }
  }

  let worldPosition: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let worldRotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  let worldScale: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

  for (const node of camera.parentChain) {
    const tTrack: IAutoMovieTrack | undefined = poseByKey?.get(
      `${node.id}:translation`,
    );
    const rTrack: IAutoMovieTrack | undefined = poseByKey?.get(
      `${node.id}:rotation`,
    );
    const sTrack: IAutoMovieTrack | undefined = poseByKey?.get(
      `${node.id}:scale`,
    );

    const localPos: IAutoMovieVector3 =
      tTrack !== undefined ? sampleVec3(tTrack, seconds) : node.translation;
    const localRot: IAutoMovieQuaternion =
      rTrack !== undefined ? sampleQuat(rTrack, seconds) : node.rotation;
    const localScale: IAutoMovieVector3 =
      sTrack !== undefined ? sampleVec3(sTrack, seconds) : node.scale;

    const scaledLocal: IAutoMovieVector3 = {
      x: localPos.x * worldScale.x,
      y: localPos.y * worldScale.y,
      z: localPos.z * worldScale.z,
    };
    worldPosition = AutoMovieGeometryVector3.add(
      worldPosition,
      AutoMovieGeometryQuaternion.rotateVector(worldRotation, scaledLocal),
    );
    worldRotation = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(worldRotation, localRot),
    );
    worldScale = {
      x: worldScale.x * localScale.x,
      y: worldScale.y * localScale.y,
      z: worldScale.z * localScale.z,
    };
  }

  const base: IAutoMovieCameraImport.ILens = camera.restLens;
  let yfov: number | null = base.yfov;
  let aspectRatio: number | null = base.aspectRatio;
  let znear: number = base.znear;
  let zfar: number | null = base.zfar;
  let xmag: number | null = base.xmag;
  let ymag: number | null = base.ymag;

  for (const track of camera.lensTracks) {
    const value: number = sampleScalar(track, seconds);
    if (track.property === "yfov" && value > 0 && value < Math.PI) yfov = value;
    else if (track.property === "aspectRatio" && value > 0 && value < Infinity)
      aspectRatio = value;
    else if (track.property === "znear" && value > 0 && value < Infinity)
      znear = value;
    else if (track.property === "zfar" && value > 0 && value < Infinity)
      zfar = value;
    else if (track.property === "xmag" && value > 0 && value < Infinity)
      xmag = value;
    else if (track.property === "ymag" && value > 0 && value < Infinity)
      ymag = value;
  }

  if (
    aspectRatio === null &&
    options.aspectRatio !== undefined &&
    options.aspectRatio > 0 &&
    options.aspectRatio < Infinity
  ) {
    aspectRatio = options.aspectRatio;
  }
  if (
    zfar === null &&
    options.defaultFarMeters !== undefined &&
    options.defaultFarMeters > znear &&
    options.defaultFarMeters < Infinity
  ) {
    zfar = options.defaultFarMeters;
  }
  if (base.type === "orthographic" && xmag !== null && ymag !== null && ymag > 0) {
    const ratio: number = xmag / ymag;
    // Guard orthographic aspect quotient overflow on tiny ymag.
    if (ratio > 0 && ratio < Infinity) aspectRatio = ratio;
  }

  const sensorHeightMm: number | null =
    base.sensorHeightMm !== null
      ? base.sensorHeightMm
      : options.sensorHeightMm !== undefined &&
          options.sensorHeightMm > 0 &&
          options.sensorHeightMm < Infinity
        ? options.sensorHeightMm
        : null;
  const aspectChanged: boolean = aspectRatio !== base.aspectRatio;
  const rawSensorWidthMm: number | null =
    !aspectChanged && base.sensorWidthMm !== null
      ? base.sensorWidthMm
      : sensorHeightMm !== null && aspectRatio !== null
        ? sensorHeightMm * aspectRatio
        : null;
  // Guard sensor-width product overflow on extreme caller dimensions.
  const sensorWidthMm: number | null =
    rawSensorWidthMm !== null &&
    rawSensorWidthMm > 0 &&
    rawSensorWidthMm < Infinity
      ? rawSensorWidthMm
      : null;
  const rawFocalLengthMm: number | null =
    base.type === "perspective" && yfov !== null && sensorHeightMm !== null
      ? sensorHeightMm / (2 * AutoMovieGeometryMath.tan(yfov / 2))
      : null;
  // Guard focal-length quotient overflow on subnormal yfov.
  const focalLengthMm: number | null =
    rawFocalLengthMm !== null &&
    rawFocalLengthMm > 0 &&
    rawFocalLengthMm < Infinity
      ? rawFocalLengthMm
      : null;

  const lens: IAutoMovieCameraImport.ILens = {
    type: base.type,
    yfov,
    aspectRatio,
    xmag,
    ymag,
    znear,
    zfar,
    sensorHeightMm,
    sensorWidthMm,
    focalLengthMm,
    shiftXMm: base.shiftXMm,
    shiftYMm: base.shiftYMm,
  };

  const filmLens: IAutoMovieFilmView["lens"] | null =
    base.type === "perspective" &&
    focalLengthMm !== null &&
    sensorWidthMm !== null &&
    sensorHeightMm !== null &&
    zfar !== null &&
    znear > 0 &&
    zfar > znear
      ? {
          focalLength: focalLengthMm,
          sensorWidth: sensorWidthMm,
          sensorHeight: sensorHeightMm,
          shiftX: base.shiftXMm,
          shiftY: base.shiftYMm,
          near: znear,
          far: zfar,
        }
      : null;

  return {
    seconds,
    camera: { position: worldPosition, rotation: worldRotation },
    lens,
    distortion: camera.distortion === null ? null : { ...camera.distortion },
    filmLens,
  };
}

function findSpan(
  times: readonly number[],
  seconds: number,
): { readonly low: number; readonly high: number; readonly dt: number; readonly u: number } {
  const n: number = times.length;
  if (n <= 1 || seconds <= times[0]!) return { low: 0, high: 0, dt: 0, u: 0 };
  if (seconds >= times[n - 1]!) return { low: n - 1, high: n - 1, dt: 0, u: 0 };
  let lo: number = 0;
  let hi: number = n - 1;
  while (hi - lo > 1) {
    const mid: number = (lo + hi) >> 1;
    if (times[mid]! <= seconds) lo = mid;
    else hi = mid;
  }
  const dt: number = times[hi]! - times[lo]!;
  const u: number = dt > 0 ? (seconds - times[lo]!) / dt : 0;
  return { low: lo, high: hi, dt, u };
}

function hermite(
  v0: number,
  outTangent: number,
  v1: number,
  inTangent: number,
  dt: number,
  u: number,
): number {
  const u2: number = u * u;
  const u3: number = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * v0 +
    dt * (u3 - 2 * u2 + u) * outTangent +
    (-2 * u3 + 3 * u2) * v1 +
    dt * (u3 - u2) * inTangent
  );
}

function sampleScalar(
  track: IAutoMovieCameraImport.ILensTrack,
  seconds: number,
): number {
  const { low, high, dt, u } = findSpan(track.times, seconds);
  if (track.interpolation === "cubicspline") {
    const v0: number = track.values[low * 3 + 1]!;
    if (low === high) return v0;
    const b0: number = track.values[low * 3 + 2]!;
    const a1: number = track.values[high * 3]!;
    const v1: number = track.values[high * 3 + 1]!;
    return hermite(v0, b0, v1, a1, dt, u);
  }
  if (track.interpolation === "step" || low === high) return track.values[low]!;
  return track.values[low]! + (track.values[high]! - track.values[low]!) * u;
}

function sampleVec3(track: IAutoMovieTrack, seconds: number): IAutoMovieVector3 {
  const { low, high, dt, u } = findSpan(track.times, seconds);
  if (track.interpolation === "cubicspline") {
    const base0: number = low * 9 + 3;
    if (low === high) {
      return {
        x: track.values[base0]!,
        y: track.values[base0 + 1]!,
        z: track.values[base0 + 2]!,
      };
    }
    const out0: number = low * 9 + 6;
    const in1: number = high * 9;
    const base1: number = high * 9 + 3;
    return {
      x: hermite(track.values[base0]!, track.values[out0]!, track.values[base1]!, track.values[in1]!, dt, u),
      y: hermite(track.values[base0 + 1]!, track.values[out0 + 1]!, track.values[base1 + 1]!, track.values[in1 + 1]!, dt, u),
      z: hermite(track.values[base0 + 2]!, track.values[out0 + 2]!, track.values[base1 + 2]!, track.values[in1 + 2]!, dt, u),
    };
  }
  const o0: number = low * 3;
  if (track.interpolation === "step" || low === high) {
    return {
      x: track.values[o0]!,
      y: track.values[o0 + 1]!,
      z: track.values[o0 + 2]!,
    };
  }
  const o1: number = high * 3;
  return {
    x: track.values[o0]! + (track.values[o1]! - track.values[o0]!) * u,
    y: track.values[o0 + 1]! + (track.values[o1 + 1]! - track.values[o0 + 1]!) * u,
    z: track.values[o0 + 2]! + (track.values[o1 + 2]! - track.values[o0 + 2]!) * u,
  };
}

function sampleQuat(
  track: IAutoMovieTrack,
  seconds: number,
): IAutoMovieQuaternion {
  const { low, high, dt, u } = findSpan(track.times, seconds);
  if (track.interpolation === "cubicspline") {
    const base0: number = low * 12 + 4;
    if (low === high) {
      return AutoMovieGeometryQuaternion.normalize({
        x: track.values[base0]!,
        y: track.values[base0 + 1]!,
        z: track.values[base0 + 2]!,
        w: track.values[base0 + 3]!,
      });
    }
    const out0: number = low * 12 + 8;
    const in1: number = high * 12;
    const base1: number = high * 12 + 4;
    return AutoMovieGeometryQuaternion.normalize({
      x: hermite(track.values[base0]!, track.values[out0]!, track.values[base1]!, track.values[in1]!, dt, u),
      y: hermite(track.values[base0 + 1]!, track.values[out0 + 1]!, track.values[base1 + 1]!, track.values[in1 + 1]!, dt, u),
      z: hermite(track.values[base0 + 2]!, track.values[out0 + 2]!, track.values[base1 + 2]!, track.values[in1 + 2]!, dt, u),
      w: hermite(track.values[base0 + 3]!, track.values[out0 + 3]!, track.values[base1 + 3]!, track.values[in1 + 3]!, dt, u),
    });
  }
  const o0: number = low * 4;
  const q0: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({
    x: track.values[o0]!,
    y: track.values[o0 + 1]!,
    z: track.values[o0 + 2]!,
    w: track.values[o0 + 3]!,
  });
  if (track.interpolation === "step" || low === high) return q0;
  const o1: number = high * 4;
  const q1: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({
    x: track.values[o1]!,
    y: track.values[o1 + 1]!,
    z: track.values[o1 + 2]!,
    w: track.values[o1 + 3]!,
  });
  return AutoMovieGeometryQuaternion.prepareArc(q0, q1)(u);
}
