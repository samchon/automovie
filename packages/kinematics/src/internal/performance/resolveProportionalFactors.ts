import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanQuantity,
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { proficiencyShare } from "../human-selection/proficiencyShare";

type Factor = IAutoMovieMotionHumanVariation.IRange | IAutoMovieMotionHumanQuantity;

function settleRange(
  factor: Context.IData<Factor>,
  proficiency: Context.IData<IAutoMovieProficiency>,
): number | undefined {
  let range: Context.IData<IAutoMovieMotionHumanVariation.IRange>;
  let share = 1;
  if ("type" in factor) {
    if (factor.type !== "range") return undefined;
    range = factor.range;
    if (factor.share !== undefined) {
      if (factor.share <= 0) return undefined;
      share = factor.share;
    }
  } else {
    range = factor;
  }
  const s = proficiencyShare(proficiency, range.axis);
  if (s >= 0 && s <= 1) {
    const value = (range.novice + (range.elite - range.novice) * s) * share;
    // Detect own-arithmetic overflow when scaling the interpolated range factor by share.
    return Math3.overflowsBinary64(value) ? undefined : value;
  }
  return undefined;
}

function scaleRecord(
  record: Readonly<Record<string, number | undefined>>,
  scale: number,
): Record<string, number> {
  const scaled: Record<string, number> = {};
  const keys = Object.keys(record);
  for (let i = 0; i < keys.length; ++i) {
    const key = keys[i]!;
    const amount = record[key];
    if (amount !== undefined) scaled[key] = amount * scale;
  }
  return scaled;
}

function resolveDistance(
  distance: Context.IData<IAutoMovieMotionFrameTargetProportional.IDistance>,
  proficiency: Context.IData<IAutoMovieProficiency>,
): Context.IData<IAutoMovieMotionFrameTargetProportional.IDistance> {
  const nextFrom = distance.from ? walk(distance.from, proficiency) : distance.from;
  const settled = distance.factor !== undefined ? settleRange(distance.factor, proficiency) : undefined;
  if (settled === undefined) {
    return nextFrom === distance.from ? distance : { ...distance, from: nextFrom };
  }
  const { factor: _omitted, metres, shares, radii, ...rest } = distance;
  return {
    ...rest,
    ...(nextFrom !== undefined ? { from: nextFrom } : {}),
    ...(metres !== undefined ? { metres: metres * settled } : {}),
    ...(shares !== undefined ? { shares: scaleRecord(shares, settled) } : {}),
    ...(radii !== undefined ? { radii: scaleRecord(radii, settled) } : {}),
  };
}

function walk<T>(value: T, proficiency: Context.IData<IAutoMovieProficiency>): T {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    let copy: unknown[] | undefined;
    for (let i = 0; i < value.length; ++i) {
      const item: unknown = value[i];
      const next = walk(item, proficiency);
      if (next !== item) {
        copy ??= value.slice();
        copy[i] = next;
      }
    }
    return (copy ?? value) as T;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  const record = value as Record<string, unknown>;
  if (record.type === "proportional" && "of" in record) {
    const target = record as unknown as Context.IData<IAutoMovieMotionFrameTargetProportional>;
    const of = walk(target.of, proficiency);
    const toward = target.toward ? walk(target.toward, proficiency) : target.toward;
    const x = target.x ? resolveDistance(target.x, proficiency) : target.x;
    const y = target.y ? resolveDistance(target.y, proficiency) : target.y;
    const z = target.z ? resolveDistance(target.z, proficiency) : target.z;
    let yaw = target.yaw;
    if (yaw !== undefined && typeof yaw === "object" && (!("type" in yaw) || yaw.type === "range")) {
      const settled = settleRange(yaw as Context.IData<Factor>, proficiency);
      if (settled !== undefined) yaw = settled;
    }
    let pitch = target.pitch;
    if (pitch !== undefined && typeof pitch === "object" && (!("type" in pitch) || pitch.type === "range")) {
      const settled = settleRange(pitch as Context.IData<Factor>, proficiency);
      if (settled !== undefined) pitch = settled;
    }
    if (of === target.of && toward === target.toward && x === target.x && y === target.y
        && z === target.z && yaw === target.yaw && pitch === target.pitch) {
      return value;
    }
    return {
      ...target,
      of,
      ...(toward !== undefined ? { toward } : {}),
      ...(x !== undefined ? { x } : {}),
      ...(y !== undefined ? { y } : {}),
      ...(z !== undefined ? { z } : {}),
      ...(yaw !== undefined ? { yaw } : {}),
      ...(pitch !== undefined ? { pitch } : {}),
    } as T;
  }
  const keys = Object.keys(record);
  let copy: Record<string, unknown> | undefined;
  for (let i = 0; i < keys.length; ++i) {
    const key = keys[i]!;
    const item = record[key];
    const next = walk(item, proficiency);
    if (next !== item) {
      copy ??= { ...record };
      copy[key] = next;
    }
  }
  return (copy ?? value) as T;
}

/**
 * Settle proficiency-ranged proportional frame factors and angles against the
 * performer's declared proficiency before transport measurement and frame resolution.
 */
export function resolveProportionalFactors<T>(
  value: T,
  proficiency: Context.IData<IAutoMovieProficiency> | undefined,
): T {
  return proficiency ? walk(value, proficiency) : value;
}
