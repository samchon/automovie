import {
  AutoMovieCoreGarmentBudget,
  AutoMovieCoreGarmentSurface,
  AutoMovieCoreKeyframeSearch,
} from "@automovie/core";
import type {
  IAutoMovieError,
  IAutoMovieGarmentHistory,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionGarmentPose as Pose } from "../../../garment/AutoMovieMotionGarmentPose";
import type { ICurvedTrack } from "./ICurvedTrack";

/**
 * Record a garment's accepted poses once, as a history read at any second of
 * its accepted prefix.
 *
 * Identifiers, clock and cost are checked before any fit. Each boundary is
 * fitted once, in time order, and each interval admitted against the
 * performed supports; a refused key keeps the prefix before it. Sampling
 * performs no placement or solve: it reads a key, a curved interval's own
 * path, or the chord between two keys.
 *
 * @param track The garment, its clock, its fitter and its interval check.
 * @returns The history, or the findings with the accepted prefix.
 */
export function recordGarmentHistory(track: Pose.ITrack | ICurvedTrack): Pose.Result {
  const { subject, item, cut, material, topology, limit } = track;
  // A live fitter may advance the authoring clock while preparing a key.
  const boundaries: Pose.IBoundary[] = track.boundaries.map(
    ({ time, support }: Pose.IBoundary): Pose.IBoundary => ({ time, support }),
  );
  const count: number = topology.masses.length;
  const errors: IAutoMovieError[] = [];
  function fail(path: string, value: unknown, expected: string): void {
    errors.push({
      domain: "geometry",
      kind: "surface",
      severity: "error",
      path,
      value,
      expected,
      reason: "The garment history cannot admit this boundary or binding.",
      fix: "Reprepare this item with a complete pose clock and a matching cut.",
    });
  }
  for (const key of ["subject", "item", "cut", "material"] as const)
    if (!track[key].trim())
      fail(key, track[key], "A nonempty generation identifier.");
  for (const [i, key] of boundaries.entries()) {
    if (
      !Number.isFinite(key.time) ||
      (i > 0 &&
        !(key.time > boundaries[i - 1]!.time &&
          Number.isFinite(key.time - boundaries[i - 1]!.time)))
    )
      fail(`boundaries[${i}].time`, key.time, "A strictly increasing finite clock.");
    if (!key.support.trim())
      fail(`boundaries[${i}].support`, key.support, "A support identity.");
  }
  const cost: IAutoMovieResult<AutoMovieCoreGarmentBudget.ICost, IAutoMovieGeometryError, null> =
    AutoMovieCoreGarmentBudget.check(
      [{ particles: count, samples: boundaries.length, copies: 1 }],
      limit,
    );
  if (!cost.success) errors.push(...cost.errors);
  if (errors.length) return { success: false, value: null, errors };
  const surface: IAutoMovieResult<AutoMovieCoreGarmentSurface.Read, IAutoMovieGeometryError, null> =
    AutoMovieCoreGarmentSurface.prepare(subject, topology);
  if (!surface.success) return surface;
  const frames: Float64Array[] = [];
  const curves: ((seconds: number) => number[])[] = [];
  for (const [i, key] of boundaries.entries()) {
    const result: IAutoMovieResult<Pose.IFit, IAutoMovieError, null> = track.fit({
      ...key,
    });
    if (!result.success) {
      errors.push(...result.errors);
      break;
    }
    const { positions, topology: binding }: Pose.IFit = result.value;
    if ((binding && binding !== topology) || positions.length !== 3 * count) {
      fail(`boundaries[${i}]`, key, "Unchanged particle layout and topology.");
      break;
    }
    const frame: Float64Array = Float64Array.from(positions);
    if (!frame.every((x: number): boolean => Number.isFinite(Math.fround(x)))) {
      fail(`boundaries[${i}].positions`, key.time, "Finite drawable XYZ positions.");
      break;
    }
    if (i > 0 && "admit" in track) {
      const interval: ReturnType<ICurvedTrack["admit"]> = track.admit(
        { ...boundaries[i - 1]! },
        { ...key },
        frames[i - 1]!,
        frame,
      );
      if (!interval.success) {
        errors.push(...interval.errors);
        break;
      }
      curves.push(interval.value);
    } else if (i > 0 && "check" in track) {
      const interval: IAutoMovieResult<unknown, IAutoMovieError, unknown> = track.check(
        { ...boundaries[i - 1]! },
        { ...key },
        frames[i - 1]!,
        frame,
      );
      if (!interval.success) {
        errors.push(...interval.errors);
        break;
      }
    }
    frames.push(frame);
  }
  const keys: Pose.IBoundary[] = boundaries.slice(0, frames.length);
  if (!keys.length) return { success: false, value: null, errors };
  const after: (t: number) => number = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    keys.length,
    (i: number): number => keys[i]!.time,
  );
  const start: number = keys[0]!.time;
  const end: number = keys[keys.length - 1]!.time;
  const read: AutoMovieCoreGarmentSurface.Read = surface.value;
  const history: IAutoMovieGarmentHistory = {
    subject,
    item,
    cut,
    material,
    start,
    end,
    sample(t: number): IAutoMovieGarmentHistory.IFrame | null {
      if (!(t >= start && t <= end)) return null;
      const i: number = after(t) - 1;
      const key: Pose.IBoundary = keys[i]!;
      if (t !== key.time && curves[i] !== undefined)
        return { time: t, support: key.support, surface: read(curves[i]!(t), i) };
      const xyz: number[] = Array.from(frames[i]!);
      if (t !== key.time) {
        const u: number = (t - key.time) / (keys[i + 1]!.time - key.time);
        const b: Float64Array = frames[i + 1]!;
        for (let j: number = 0; j < xyz.length; ++j)
          xyz[j] = xyz[j]! * (1 - u) + b[j]! * u;
      }
      return { time: t, support: key.support, surface: read(xyz, i) };
    },
  };
  return keys.length === boundaries.length
    ? { success: true, value: history }
    : { success: false, value: history, errors };
}
