import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSystem } from "./IBoundedSystem";
import type { IMassRow } from "./IMassRow";
import { isScalarNormalContact } from "./isScalarNormalContact";
import { stateContactRows } from "./stateContactRows";

/**
 * Assemble the scaled bounded-contact linear system for feasibility (`farthest === null`),
 * unboxed free-place projection (`farthest === Infinity`), or boxed directional search
 * (`farthest` finite).
 *
 * Contacts that satisfy `isScalarNormalContact` allocate one signed normal magnitude unknown
 * per corner (`f = fn * normal`) instead of three Cartesian force unknowns and two tangent
 * zero equalities, while sliding, frictional, normal-free, and infinite-pull contacts keep
 * their full 3D force unknowns and laws.
 */
export function buildBoundedSystem(
  { contacts, force, twist }: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
  about: Vector,
  length: number,
  farthest: number | null,
): IBoundedSystem | null {
  const size: number = V.length(force);
  if (!(size > 0)) return null;
  const along: Vector = V.scale(force, 1 / size);
  const withPlace: boolean = farthest !== null;
  const units: number[] = withPlace ? [length, length] : [];
  const rows: IMassRow[] =
    farthest !== null && farthest < Infinity
      ? [
          { on: [[0, 1]], lower: -farthest, upper: farthest, unit: length },
          { on: [[1, 1]], lower: -farthest, upper: farthest, unit: length },
        ]
      : [];
  const corners: {
    readonly first: number;
    readonly arm: Vector;
    readonly contact: number;
    readonly normal: Vector | null;
  }[] = [];

  for (const [index, contact] of contacts.entries()) {
    const scalar: boolean = isScalarNormalContact(contact);
    const contactNormal: Vector | null = scalar ? contact.normal : null;
    const firsts: readonly number[] = contact.corners.map((corner) => {
      const first: number = scalar
        ? units.push(size) - 1
        : units.push(size, size, size) - 3;
      corners.push({
        first,
        arm: V.subtract(corner, about),
        contact: index,
        normal: contactNormal,
      });
      return first;
    });
    const shared: boolean =
      !!contact.normal &&
      !!contact.pull &&
      contact.pull < Infinity &&
      firsts.length > 1;
    const parts: readonly number[] | null = shared
      ? firsts.map(() => units.push(1) - 1)
      : null;
    rows.push(...stateContactRows(contact, firsts, parts, size, true, scalar));
    if (contact.share !== null) {
      if (scalar && contactNormal !== null) {
        const shareDot: number = V.dot(along, contactNormal);
        rows.push({
          on: firsts.map((first) => [first, shareDot] as const),
          lower: contact.share * size,
          upper: contact.share * size,
          unit: size,
        });
      } else {
        rows.push({
          on: firsts.flatMap(
            (first) =>
              [
                [first, along.x],
                [first + 1, along.y],
                [first + 2, along.z],
              ] as const,
          ),
          lower: contact.share * size,
          upper: contact.share * size,
          unit: size,
        });
      }
    }
  }
  if (units.length === 0) return null;

  // The moment of the whole force at the place `(x, 0, z)` stands on the other side of each row.
  const levers: readonly (readonly [x: number, z: number])[] = [
    [0, force.y],
    [force.z, -force.x],
    [-force.y, 0],
  ];
  const axes: readonly Vector[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];
  for (let rowIndex: number = 0; rowIndex < axes.length; ++rowIndex) {
    const axis: Vector = axes[rowIndex]!;
    const forceTerms: (readonly [number, number])[] = [];
    const momentTerms: (readonly [number, number])[] = [];
    for (let c: number = 0; c < corners.length; ++c) {
      const { first, arm, normal } = corners[c]!;
      const momentWay: Vector = V.cross(axis, arm);
      if (normal !== null) {
        forceTerms.push([first, V.dot(axis, normal)]);
        momentTerms.push([first, V.dot(momentWay, normal)]);
      } else {
        forceTerms.push([first, axis.x], [first + 1, axis.y], [first + 2, axis.z]);
        momentTerms.push(
          [first, momentWay.x],
          [first + 1, momentWay.y],
          [first + 2, momentWay.z],
        );
      }
    }
    if (withPlace) {
      const [lx, lz]: readonly [number, number] = levers[rowIndex]!;
      momentTerms.push([0, lx], [1, lz]);
    }
    const pushed: number = V.dot(force, axis);
    const turned: number = twist * V.dot(along, axis);
    rows.push({
      on: forceTerms,
      lower: pushed,
      upper: pushed,
      unit: size,
    });
    rows.push({
      on: momentTerms,
      lower: turned,
      upper: turned,
      unit: size * length,
    });
  }

  let entryCount: number = 0;
  for (let r: number = 0; r < rows.length; ++r) entryCount += rows[r]!.on.length;
  const entryRows: Int32Array = new Int32Array(entryCount);
  const entryCols: Int32Array = new Int32Array(entryCount);
  const entryVals: Float64Array = new Float64Array(entryCount);
  const lower: number[] = new Array<number>(rows.length);
  const upper: number[] = new Array<number>(rows.length);
  let cursor: number = 0;
  for (let r: number = 0; r < rows.length; ++r) {
    const row: IMassRow = rows[r]!;
    const rowStart: number = cursor;
    let maxAbs: number = 0;
    for (let t: number = 0; t < row.on.length; ++t) {
      const [unknown, factor] = row.on[t]!;
      const val: number = (factor * units[unknown]!) / row.unit;
      entryRows[cursor] = r;
      entryCols[cursor] = unknown;
      entryVals[cursor] = val;
      const absVal: number = Math.abs(val);
      if (absVal > maxAbs) maxAbs = absVal;
      ++cursor;
    }
    let lo: number = row.lower / row.unit;
    let hi: number = row.upper / row.unit;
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
          entryVals[i] = entryVals[i]! * STAGE_UP;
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
            entryVals[i] = entryVals[i]! * inv;
          lo = lo === -Infinity ? -Infinity : lo * inv;
          hi = hi === Infinity ? Infinity : hi * inv;
        }
      }
    }
    lower[r] = lo;
    upper[r] = hi;
  }

  return {
    rows: rows.length,
    columns: units.length,
    entryCount,
    entryRows,
    entryCols,
    entryVals,
    lower,
    upper,
    units,
    size,
    corners: corners.map(({ first, contact, normal }) => ({
      first,
      contact,
      normal,
    })),
  };
}

/** Stage-up multiplier for safely normalizing subnormal/tiny nonzero rows without overflow. */
const STAGE_UP: number = 1e150;

/** Threshold below which a nonzero row scales up by `STAGE_UP` before final unit normalization. */
const STAGE_MIN: number = 1e-150;

/** Largest scaled finite RHS magnitude permitted after row normalization. */
const MAX_SCALED_BOUND: number = 1e150;
