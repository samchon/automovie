import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedValues } from "./IBoundedValues";
import type { IBoundedWriter } from "./IBoundedWriter";
import { isScalarNormalContact } from "./isScalarNormalContact";
import { stateContactRows } from "./stateContactRows";

/**
 * Write directly into the prepared CSC slots. Each row names a column at most
 * once. On first use record the coordinates in the same declaration order.
 */
export function writeBoundedSystem(
  { contacts, force, twist }: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
  about: IAutoMovieVector3,
  length: number,
  farthest: number | null,
  value: number[],
  layout: IEntries | Int32Array,
): IBoundedValues | null {
  const size: number = AutoMovieGeometryVector3.length(force);
  if (size <= 0) return null;
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(force, 1 / size);
  const withPlace: boolean = farthest !== null;
  const units: number[] = withPlace ? [length, length] : [];
  const lower: number[] = [];
  const upper: number[] = [];
  const corners: IBoundedValues["corners"][number][] = [];
  const blocks: IBoundedValues["blocks"][number][] = [];
  const arms: IAutoMovieVector3[] = [];
  const slots: Int32Array | null = layout instanceof Int32Array ? layout : null;
  let rowStart: number = 0;
  let cursor: number = 0;
  function offset(i: number): number {
    return slots === null ? i : slots[i]!;
  }
  function term(column: number, factor: number): void {
    if (!(layout instanceof Int32Array)) {
      layout.rows.push(lower.length);
      layout.columns.push(column);
    }
    value[offset(cursor++)] = factor * units[column]!;
  }
  function finish(low: number, high: number, unit: number): void {
    let maxAbs: number = 0;
    for (let i: number = rowStart; i < cursor; ++i) {
      const at: number = offset(i);
      const scaled: number = value[at]! / unit;
      // CSC scatter adds each term to a positive zero.
      value[at] = slots === null ? scaled : 0 + scaled;
      maxAbs = Math.max(maxAbs, Math.abs(scaled));
    }
    let lo: number = low / unit;
    let hi: number = high / unit;
    // Normalize every representable small nonzero row (e.g. slight normal tilt `e = 1e-7`,
    // `e = 2^-48`, or subnormal `e = 1e-310`) to unit max coefficient in safe stages so
    // both active-set checks and Clarabel enforce its exact geometry without underflow or overflow.
    if (maxAbs > 0 && maxAbs < 1e-2) {
      let curMax: number = maxAbs;
      while (curMax > 0 && curMax < STAGE_MIN) {
        const loOk: boolean =
          lo === -Infinity || Math.abs(lo * STAGE_UP) <= MAX_SCALED_BOUND;
        const hiOk: boolean =
          hi === Infinity || Math.abs(hi * STAGE_UP) <= MAX_SCALED_BOUND;
        if (!loOk || !hiOk) break;
        for (let i: number = rowStart; i < cursor; ++i)
          value[offset(i)] = value[offset(i)]! * STAGE_UP;
        lo = lo === -Infinity ? -Infinity : lo * STAGE_UP;
        hi = hi === Infinity ? Infinity : hi * STAGE_UP;
        curMax *= STAGE_UP;
      }
      // Final dimensionless scaling pass for rows with max coefficient in [STAGE_MIN, 1e-2).
      if (curMax >= STAGE_MIN && curMax < 1e-2) {
        const inv: number = 1 / curMax;
        const loOk: boolean =
          lo === -Infinity || Math.abs(lo * inv) <= MAX_SCALED_BOUND;
        const hiOk: boolean =
          hi === Infinity || Math.abs(hi * inv) <= MAX_SCALED_BOUND;
        if (inv < Infinity && loOk && hiOk) {
          for (let i: number = rowStart; i < cursor; ++i)
            value[offset(i)] = value[offset(i)]! * inv;
          lo = lo === -Infinity ? -Infinity : lo * inv;
          hi = hi === Infinity ? Infinity : hi * inv;
        }
      }
    }
    lower.push(lo);
    upper.push(hi);
    rowStart = cursor;
  }

  const writer: IBoundedWriter = { term, finish };
  if (farthest !== null && farthest < Infinity) {
    term(0, 1);
    finish(-farthest, farthest, length);
    term(1, 1);
    finish(-farthest, farthest, length);
  }
  for (const [index, contact] of contacts.entries()) {
    const scalar: boolean = isScalarNormalContact(contact);
    const normal: IAutoMovieVector3 | null = scalar ? contact.normal : null;
    const first: number = units.length;
    const row: number = lower.length;
    const count: number = contact.corners.length;
    for (const corner of contact.corners) {
      corners.push({ first: units.length, contact: index, normal });
      arms.push(AutoMovieGeometryVector3.subtract(corner, about));
      if (scalar) units.push(size);
      else units.push(size, size, size);
    }
    const parts: number | null =
      contact.normal && contact.pull && contact.pull < Infinity && count > 1
        ? units.length
        : null;
    if (parts !== null) for (let i: number = 0; i < count; ++i) units.push(1);
    stateContactRows(contact, first, count, parts, size, scalar, writer);
    if (contact.share !== null) {
      for (let i: number = 0; i < count; ++i) {
        if (normal !== null) term(first + i, AutoMovieGeometryVector3.dot(along, normal));
        else {
          term(first + 3 * i, along.x);
          term(first + 3 * i + 1, along.y);
          term(first + 3 * i + 2, along.z);
        }
      }
      finish(contact.share * size, contact.share * size, size);
    }
    blocks.push({ first, end: units.length, row, limit: lower.length });
  }
  if (units.length === 0) return null;

  // Only the six wrench rows cross contact boundaries.
  for (let i: number = 0; i < AXES.length; ++i) {
    const axis: IAutoMovieVector3 = AXES[i]!;
    for (const { first, normal } of corners) {
      if (normal !== null) term(first, AutoMovieGeometryVector3.dot(axis, normal));
      else {
        term(first, axis.x);
        term(first + 1, axis.y);
        term(first + 2, axis.z);
      }
    }
    const pushed: number = AutoMovieGeometryVector3.dot(force, axis);
    finish(pushed, pushed, size);
    for (let j: number = 0; j < corners.length; ++j) {
      const { first, normal } = corners[j]!;
      const way: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(axis, arms[j]!);
      if (normal !== null) term(first, AutoMovieGeometryVector3.dot(way, normal));
      else {
        term(first, way.x);
        term(first + 1, way.y);
        term(first + 2, way.z);
      }
    }
    if (withPlace) {
      term(0, i === 0 ? 0 : i === 1 ? force.z : -force.y);
      term(1, i === 0 ? force.y : i === 1 ? -force.x : 0);
    }
    const turned: number = twist * AutoMovieGeometryVector3.dot(along, axis);
    finish(turned, turned, size * length);
  }
  return {
    rows: lower.length,
    columns: units.length,
    lower,
    upper,
    units,
    size,
    corners,
    blocks,
  };
}

interface IEntries {
  readonly rows: number[];
  readonly columns: number[];
}

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** Stage-up multiplier for safely normalizing subnormal/tiny nonzero rows without overflow. */
const STAGE_UP: number = 1e150;

/** Threshold below which a nonzero row scales up by `STAGE_UP` before final unit normalization. */
const STAGE_MIN: number = 1e-150;

/** Largest scaled finite RHS magnitude permitted after row normalization. */
const MAX_SCALED_BOUND: number = 1e150;
