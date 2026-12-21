import type {
  AutoMovieExportMetric, IAutoMovieCamera, IAutoMovieExportOptions, IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan,
  IAutoMovieLight,
} from "@automovie/interface";

import type { IDeliverySpan } from "./IDeliverySpan";
import { trackMetric } from "./trackMetric";

// Retain the recipient-precision checks of resolveGltfOptics, fitsGltfSpot,
// fitsGltfProjection and readGltfSample through the compiler handoff.
export function prepareDeliveryTrack(
  span: IDeliverySpan, track: IAutoMovieExportSource.IChannel, binding: IAutoMovieFilmDeliveryPlan.IBinding,
  target: IAutoMovieExportOptions.ITarget,
): { metric: AutoMovieExportMetric; read(row: ArrayLike<number>): Float64Array | null } | null {
  const { path, source, interpolation } = track;
  const { scene } = span;
  if (interpolation === "CUBICSPLINE" && (!track.derivative || path === "rotation" || binding.type === "pointer"))
    return null;
  let metric: AutoMovieExportMetric = trackMetric(path);
  let accepts: (tuple: Float64Array) => boolean = (): boolean => true;
  let width: number = 1;
  if (binding.type === "node") {
    width = path === "rotation" ? 4 : path === "weights" ? 0 : 3;
    if (path === "scale") accepts = (tuple): boolean => tuple.every((v): boolean => Math.fround(v) > 0);
    if (path === "rotation") accepts = (tuple): boolean => {
      const norm: number = Math.hypot(...tuple);
      // Reject zero or overflowed quaternion norm before normalization.
      if (norm > 0 && norm < Infinity) {
        for (let i: number = 0; i < 4; ++i) tuple[i] = tuple[i]! / norm;
        return true;
      }
      return false;
    };
  } else {
    if (!scene || source.length !== 4 || source[0] !== "scene" || source[1] !== scene.id ||
      (span.localStart !== span.localEnd && !target.extensions.includes("KHR_animation_pointer"))) return null;
    if (path === "yfov") {
      const cameras: IAutoMovieCamera[] = scene.cameras.filter((item): boolean => item.id === source[3]);
      if (source[2] !== "camera" || cameras.length !== 1 || !span.aspect ||
        !/^\/cameras\/(0|[1-9]\d*)\/perspective\/yfov$/u.test(binding.pointer)) return null;
      const near: number = Math.fround(cameras[0]!.near);
      const far: number = Math.fround(cameras[0]!.far);
      const aspect: number = Math.fround(span.aspect);
      const depth: number = 2 * near / (1 - near / far);
      accepts = ([angle]): boolean => {
        const fov: number = Math.fround(angle!);
        const y: number = 1 / Math.tan(fov / 2);
        return fov > 0 && fov < Math.PI && [y, y / aspect, depth].every(
          // Reject binary32 conversion overflow on perspective projection entries.
          (n: number): boolean => {
            const encoded: number = Math.fround(n);
            return encoded > 0 && encoded < Infinity;
          });
      };
    } else {
      const lights: IAutoMovieLight[] = scene.lights.filter((item): boolean => item.id === source[3]);
      const light: IAutoMovieLight | undefined = lights[0];
      const match: RegExpExecArray | null =
        /^\/extensions\/KHR_lights_punctual\/lights\/(?:0|[1-9]\d*)\/(.+)$/u.exec(binding.pointer);
      if (!light || source[2] !== "light" || lights.length !== 1 ||
        match?.[1] !== (path === "coneAngle" ? "spot/outerConeAngle" : path)) return null;
      if (path === "coneAngle") {
        const fraction: number | undefined = target.spotPenumbra;
        if (light.type !== "spot" || fraction === undefined || !(fraction > 0 && fraction <= 1)) return null;
        accepts = (tuple): boolean => {
          const outer: number = tuple[0]!;
          const inner: number = outer * (1 - fraction);
          tuple[1] = inner;
          const a: number = Math.fround(outer);
          const b: number = Math.fround(inner);
          return outer > 0 && outer <= Math.PI / 2 && a <= Math.PI / 2 && b < a &&
            Math.fround(Math.cos(inner)) > Math.fround(Math.cos(outer)) &&
            Math.fround(Math.cos(b)) > Math.fround(Math.cos(a));
        };
      } else if (path === "color") {
        width = 3;
        accepts = (tuple): boolean => tuple.every((v): boolean => v === 0 || (v <= 1 && Math.fround(v) > 0));
      } else if (path === "intensity") {
        if (light.type === "directional") metric = "illuminance-lux";
        accepts = ([v]): boolean => v === 0 || Math.fround(v!) > 0;
      } else if (path === "range" && "range" in light && light.range !== null && light.range !== undefined)
        accepts = ([v]): boolean => Math.fround(v!) > 0;
      else return null;
    }
  }
  return { metric, read(row: ArrayLike<number>): Float64Array | null {
    if (!row.length || (width && row.length !== width)) return null;
    const tuple: Float64Array = new Float64Array(path === "coneAngle" ? 2 : row.length);
    tuple.set(row);
    // Reject binary32 conversion overflow before publishing glTF FLOAT samples.
    return tuple.every((v): boolean => Math.abs(Math.fround(v)) < Infinity) && accepts(tuple) ? tuple : null;
  } };
}
