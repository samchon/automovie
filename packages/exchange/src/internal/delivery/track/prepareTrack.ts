import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCamera,
  IAutoMovieFilmDeliveryCapture,
} from "@automovie/interface";

import { fitsGltfProjection } from "../gltf/fitsGltfProjection";
import { fitsGltfSpot } from "../gltf/fitsGltfSpot";
import { TRACK_VALUES } from "./TRACK_VALUES";
import { trackProblem } from "./trackProblem";

/** Length error of a unit quaternion whose four numbers are rounded to binary32. */
const UNIT_ROUNDING: number = 1 / 0x800000;

/**
 * Prepare to read one channel for the glTF property that it is bound to. The binding
 * has already found that property, so only the values are judged here. A value that
 * the format can hold but no recipient promises to show as meant is read and told.
 *
 * @returns Null where the property takes no such channel.
 */
export function prepareTrack(
  { channel, binding, target, scene, aspect, tell: report }: IAutoMovieFilmDeliveryCapture.IPrepareProps,
): ReturnType<IAutoMovieFilmDeliveryCapture.IWriter["prepareTrack"]> {
  const { path, source, interpolation } = channel;
  const cubic: boolean = interpolation === "CUBICSPLINE";
  if (cubic && (!channel.derivative || binding.type === "pointer")) return null;
  const { components } = TRACK_VALUES[path];
  const settle: ((tuple: Float64Array) => Float64Array | null) | null = settler();
  return settle && ((row: ArrayLike<number>): Float64Array | null => {
    if (!row.length || (components !== null && row.length !== components))
      return null;
    const tuple: Float64Array = Float64Array.from(row);
    // A number beyond binary32 would be written as infinity.
    return tuple.every((entry): boolean => Math.abs(Math.fround(entry)) < Infinity)
      ? settle(tuple)
      : null;
  });

  function tell(reason: string): void {
    report(trackProblem(reason, binding.path));
  }

  /** Read a value as the property takes it, or null where the property has no such value. */
  function settler(): ((tuple: Float64Array) => Float64Array | null) | null {
    switch (path) {
      case "translation":
      case "weights":
        return (tuple): Float64Array => tuple;
      case "scale":
        // glTF hides what a node holds while its scale is zero on all three axes.
        // Zero on one axis alone would flatten a surface and leave it no normal.
        return (tuple): Float64Array => {
          if (
            !tuple.every((entry): boolean => entry === 0) &&
            !tuple.every((entry): boolean => Math.fround(entry) > 0)
          )
            tell("A scale that is zero or negative on an axis flattens or mirrors what the node holds.");
          return tuple;
        };
      case "rotation":
        return turn;
      case "yfov": {
        const camera: IAutoMovieCamera | undefined = scene?.cameras.find(
          ({ id }): boolean => id === source[3],
        );
        if (!camera || !aspect) return null;
        const [ratio, near, far]: number[] = [
          Math.fround(aspect),
          Math.fround(camera.near),
          Math.fround(camera.far),
        ];
        return (tuple): Float64Array | null =>
          fitsGltfProjection(Math.fround(tuple[0]!), ratio!, near!, far!)
            ? tuple
            : null;
      }
      case "coneAngle": {
        const penumbra: number | undefined = target.spotPenumbra;
        if (penumbra === undefined) return null;
        return (tuple): Float64Array | null => {
          const outer: number = tuple[0]!;
          const inner: number = outer * (1 - penumbra);
          return fitsGltfSpot(outer, inner) && Math.fround(outer) <= Math.PI / 2
            ? Float64Array.of(outer, inner)
            : null;
        };
      }
      case "color":
        return (tuple): Float64Array => {
          if (!tuple.every((entry): boolean => entry >= 0 && entry <= 1))
            tell("A light colour outside 0 to 1 is written at the nearest limit.");
          return tuple.map((entry): number => Math.min(1, Math.max(0, entry)));
        };
      case "intensity":
        return (tuple): Float64Array | null =>
          tuple[0] === 0 || Math.fround(tuple[0]!) > 0 ? tuple : null;
      case "range":
        return (tuple): Float64Array | null =>
          Math.fround(tuple[0]!) > 0 ? tuple : null;
    }
  }

  function turn(tuple: Float64Array): Float64Array | null {
    const [x, y, z, w]: number[] = Array.from(tuple);
    const norm: number = AutoMovieGeometryMath.hypot(x!, y!, z!, w!);
    if (norm === 0) return null;
    if (!cubic) return tuple.map((entry): number => entry / norm);
    // The knots of a cubic turn enter its polynomial as they are written, and
    // the recipient divides by the length afterwards.
    if (Math.abs(norm - 1) > UNIT_ROUNDING)
      tell("A knot of a cubic turn is no unit quaternion.");
    return tuple;
  }
}
