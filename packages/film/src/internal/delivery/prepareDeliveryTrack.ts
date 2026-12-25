import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieExportMetric,
  IAutoMovieCamera,
  IAutoMovieExportOptions,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieLight,
} from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import type { IDeliveryProperty } from "./IDeliveryProperty";
import type { IDeliverySpan } from "./IDeliverySpan";

/** Length error of a unit quaternion whose four numbers are rounded to binary32. */
const UNIT_ROUNDING: number = 1 / 0x800000;

/**
 * Prepare to read one channel for its destination, or answer null when the
 * destination cannot take it. A value the format can hold but no recipient
 * promises to show as meant is read and told. Retain the recipient-precision
 * checks of resolveGltfOptics, fitsGltfSpot, fitsGltfProjection and
 * readGltfSample through the compiler handoff.
 */
export function prepareDeliveryTrack(
  span: IDeliverySpan, track: IAutoMovieExportSource.IChannel, binding: IAutoMovieFilmDeliveryPlan.IBinding,
  target: IAutoMovieExportOptions.ITarget,
  tell: (reason: string) => void,
): { metric: AutoMovieExportMetric; read(
  row: ArrayLike<number>,
): Float64Array | null
} | null {
  const { path, source, interpolation } = track;
  const { scene } = span;
  const property: IDeliveryProperty = DELIVERY_PROPERTIES[path];
  if (
    interpolation === "CUBICSPLINE" &&
    (!track.derivative ||
    binding.type === "pointer")
  )
    return null;
  let metric: AutoMovieExportMetric = property.metrics[0];
  let accepts: (tuple: Float64Array) => boolean = (): boolean => true;
  const width: number | null = property.components;
  if (binding.type === "node") {
    // glTF hides what a node holds while its scale is zero on all three axes.
    // Zero on one axis alone would flatten a surface and leave it no normal.
    if (path === "scale") accepts = (tuple): boolean => {
      if (
        !tuple.every((entry): boolean => entry === 0) &&
        !tuple.every((
        entry,
      ): boolean => Math.fround(entry) > 0)
      )
        tell("A scale that is zero or negative on an axis flattens or mirrors what the node holds.");
      return true;
    };
    if (path === "rotation") accepts = (tuple): boolean => {
      const norm: number = AutoMovieGeometryMath.hypot(
        tuple[0]!,
        tuple[1]!,
        tuple[2]!,
        tuple[3]!,
      );
      // The knots of a cubic turn enter its polynomial as they are written, and
      // the recipient divides by the length afterwards.
      if (interpolation === "CUBICSPLINE") {
        if (Math.abs(norm - 1) > UNIT_ROUNDING)
          tell("A knot of a cubic turn is no unit quaternion.");
        return norm > 0;
      }
      // Reject zero or overflowed quaternion norm before normalization.
      if (norm > 0 && norm < Infinity) {
        tuple[0] = tuple[0]! / norm;
        tuple[1] = tuple[1]! / norm;
        tuple[2] = tuple[2]! / norm;
        tuple[3] = tuple[3]! / norm;
        return true;
      }
      return false;
    };
  } else {
    if (!scene || source.length !== 4 || source[0] !== "scene" || source[1] !== scene.id ||
      (span.localStart !== span.localEnd &&
        !target.extensions.includes("KHR_animation_pointer"))) return null;
    if (path === "yfov") {
      const cameras: IAutoMovieCamera[] = scene.cameras.filter(
        (item): boolean => item.id === source[3],
      );
      if (source[2] !== "camera" || cameras.length !== 1 || !span.aspect ||
        // Only a perspective camera has an angle of view.
        (cameras[0]!.projection?.type ?? "perspective") !== "perspective" ||
        !/^\/cameras\/(0|[1-9]\d*)\/perspective\/yfov$/u.test(binding.pointer)) return null;
      const near: number = Math.fround(cameras[0]!.near);
      const far: number = Math.fround(cameras[0]!.far);
      const aspect: number = Math.fround(span.aspect);
      const depth: number = 2 * near / (1 - near / far);
      const encodedDepth: number = Math.fround(depth);
      const depthValid: boolean = encodedDepth > 0 && encodedDepth < Infinity;
      accepts = (tuple): boolean => {
        const fov: number = Math.fround(tuple[0]!);
        const y: number = 1 / AutoMovieGeometryMath.tan(fov / 2);
        const fy: number = Math.fround(y);
        const fx: number = Math.fround(y / aspect);
        // Reject binary32 conversion overflow on perspective projection entries.
        return fov > 0 && fov < Math.PI && depthValid &&
          fy > 0 && fy < Infinity && fx > 0 && fx < Infinity;
      };
    } else {
      const lights: IAutoMovieLight[] = scene.lights.filter(
        (item): boolean => item.id === source[3],
      );
      const light: IAutoMovieLight | undefined = lights[0];
      const match: RegExpExecArray | null =
        /^\/extensions\/KHR_lights_punctual\/lights\/(?:0|[1-9]\d*)\/(.+)$/u.exec(
          binding.pointer,
        );
      if (!light || source[2] !== "light" || lights.length !== 1 ||
        match?.[1] !== property.streams[0]) return null;
      if (path === "coneAngle") {
        const fraction: number | undefined = target.spotPenumbra;
        if (
          light.type !== "spot" ||
          fraction === undefined ||
          fraction <= 0 ||
          fraction > 1
        )
          return null;
        accepts = (tuple): boolean => {
          const outer: number = tuple[0]!;
          const inner: number = outer * (1 - fraction);
          tuple[1] = inner;
          const a: number = Math.fround(outer);
          const b: number = Math.fround(inner);
          return outer > 0 && outer <= Math.PI / 2 && a <= Math.PI / 2 && b < a &&
            Math.fround(AutoMovieGeometryMath.cos(inner)) >
              Math.fround(AutoMovieGeometryMath.cos(outer)) &&
            Math.fround(AutoMovieGeometryMath.cos(b)) >
              Math.fround(AutoMovieGeometryMath.cos(a));
        };
      } else if (path === "color") {
        accepts = (tuple): boolean => {
          for (let i: number = 0; i < tuple.length; ++i) {
            if (tuple[i]! >= 0 && tuple[i]! <= 1) continue;
            tell("A light colour outside 0 to 1 is written at the nearest limit.");
            tuple[i] = tuple[i]! > 1 ? 1 : 0;
          }
          return true;
        };
      } else if (path === "intensity") {
        if (light.type === "directional")
          metric = property.metrics[1] ?? metric;
        accepts =
          (tuple): boolean => tuple[0] === 0 ||
          Math.fround(tuple[0]!) > 0;
      } else if (
        path === "range" &&
        "range" in light &&
        light.range !== null &&
        light.range !== undefined
      )
        accepts = (tuple): boolean => Math.fround(tuple[0]!) > 0;
      else return null;
    }
  }
  return { metric, read(row: ArrayLike<number>): Float64Array | null {
    const len: number = row.length;
    if (!len || (width !== null && len !== width)) return null;
    const tuple: Float64Array = new Float64Array(len * property.streams.length);
    tuple.set(row);
    // Reject binary32 conversion overflow before publishing glTF FLOAT samples.
    for (let i: number = 0; i < tuple.length; ++i)
      if (Math.abs(Math.fround(tuple[i]!)) < Infinity) continue;
      else return null;
    return accepts(tuple) ? tuple : null;
  } };
}
