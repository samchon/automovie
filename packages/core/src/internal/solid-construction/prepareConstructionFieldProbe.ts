import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCoreMetaball } from "../../geometry/surface/AutoMovieCoreMetaball";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";
import type { IConstructionAnswer } from "./IConstructionAnswer";
import type { IConstructionFieldFrame } from "./IConstructionFieldFrame";
import type { IConstructionFieldProbe } from "./IConstructionFieldProbe";
import type { IConstructionFieldRequest } from "./IConstructionFieldRequest";

/**
 * Bind one untrimmed chart sample to its Cartesian frame. Snapshot the
 * millimetre-to-metre conversion once per chart edit. A later field edit
 * supplies its own prepared evaluator and cannot invalidate the source.
 * The caller retains the source answer and its ordered loft diagnostics.
 */
export function prepareConstructionFieldProbe(
  answer: IConstructionAnswer,
  frame: IConstructionFieldFrame,
): IAutoMovieResult<IConstructionFieldProbe, IAutoMovieGeometryError, null> {
  if (!answer.result.success) return answer.result;
  if (answer.type === "section")
    return refuseGeometry("measurement", "Select one chart location before evaluating a field.");
  const { origin, x, y, z } = frame;
  function dot(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  // Bound accumulated round-off from normalized double-precision axes.
  const tolerance: number = 64 * Number.EPSILON;
  if (!origin.every(Number.isFinite) || ![x, y, z].every(
    (axis: Readonly<AutoMovieVector3Tuple>): boolean => Math.abs(dot(axis, axis) - 1) <= tolerance,
  ) || Math.max(Math.abs(dot(x, y)), Math.abs(dot(y, z)), Math.abs(dot(z, x))) > tolerance)
    return refuseGeometry("measurement", "The field requires a finite orthonormal frame.");
  function local(
    world: AutoMovieVector3Tuple,
    position: boolean,
  ): AutoMovieVector3Tuple {
    const delta: AutoMovieVector3Tuple = [
      world[0] / CONSTRUCTION_VIEWS_SCALE - (position ? origin[0] : 0),
      world[1] / CONSTRUCTION_VIEWS_SCALE - (position ? origin[1] : 0),
      world[2] / CONSTRUCTION_VIEWS_SCALE - (position ? origin[2] : 0),
    ];
    return [dot(x, delta), dot(y, delta), dot(z, delta)];
  }
  const point: Readonly<AutoMovieVector3Tuple> = Object.freeze(
    local(
      answer.type === "point" ? answer.result.value : answer.result.value.p,
      true,
    ),
  );
  if (!point.every(Number.isFinite))
    return refuseGeometry("measurement", "The chart position must be finite.");
  const u: AutoMovieVector3Tuple | undefined = answer.type === "jet"
    ? local(answer.result.value.u, false)
    : undefined;
  const v: AutoMovieVector3Tuple | undefined = answer.type === "jet"
    ? local(answer.result.value.v, false)
    : undefined;
  if (
    u !== undefined &&
    (!u.every(Number.isFinite) ||
    !v!.every(Number.isFinite))
  )
    return refuseGeometry("measurement", "Chart derivatives must be finite.");
  return {
    ...answer.result,
    value(
      input: IConstructionFieldRequest,
    ): ReturnType<IConstructionFieldProbe> {
      if (input.frame !== frame)
        return refuseGeometry("measurement", "Chart and density use different local frames.");
      const type: IConstructionFieldRequest["type"] = input.type;
      if (type === "density")
        return { success: true, value: { type: "density", density: input.field.density(point) } };
      if (type !== "differential")
        return refuseGeometry("measurement", "Unknown field projection.", { value: type });
      if (u === undefined || v === undefined)
        return refuseGeometry("measurement", "A density differential requires a chart jet.");
      const sample: AutoMovieCoreMetaball.ISample = input.field.sample(point);
      const [gx, gy, gz] = sample.gradient;
      const station: number = gx * u[0] + gy * u[1] + gz * u[2];
      const phase: number = gx * v[0] + gy * v[1] + gz * v[2];
      if (!Number.isFinite(station) || !Number.isFinite(phase))
        return refuseGeometry("measurement", "The density differential is not representable.");
      return {
        success: true,
        value: {
          type: "differential", density: sample.density, station, phase,
          stationaryThreshold: sample.stationaryThreshold,
        },
      };
    },
  };
}
