import {
  AutoMovieGeometrySparseQuadratic as Quadratic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILevelPoint } from "./ILevelPoint";
import type { IMassRow } from "./IMassRow";
import { compressMassColumns } from "./compressMassColumns";
import { stateContactRows } from "./stateContactRows";

/**
 * Prepare a single-point feasibility check for bounded support contacts at the load line.
 *
 * Unlike full support-region outlining (which solves many linear programs along cutting-plane
 * directions), testing whether a single load line lies inside the support region is one linear
 * feasibility program with zero objective. Reusing the prepared sparse factorization across
 * consecutive samples with identical contact sparsity avoids repeated symbolic analysis while
 * preserving exact equivalence with `searchBoundedLoad`.
 */
export function prepareBoundedFeasibility(): (
  question: IBearingQuestion,
  line: ILevelPoint,
) => boolean {
  let latest: {
    readonly rows: number;
    readonly columns: number;
    readonly hStart: readonly number[];
    readonly hIndex: readonly number[];
    readonly cStart: readonly number[];
    readonly cIndex: readonly number[];
    readonly prepared: Quadratic.IPrepared;
  } | null = null;

  return (
    { contacts, force, twist, height }: IBearingQuestion,
    line: ILevelPoint,
  ): boolean => {
    const size: number = V.length(force);
    if (!(size > 0)) return false;
    const along: Vector = V.scale(force, 1 / size);
    const corners: { readonly first: number; readonly arm: Vector }[] = [];
    const units: number[] = [];
    const rows: IMassRow[] = [];
    const about: Vector = { x: line.x, y: height, z: line.z };
    const allCorners: readonly Vector[] = contacts.flatMap(
      (contact) => contact.corners,
    );
    const length: number = Math.max(
      ...allCorners.map((corner) => V.distance(corner, about)),
    ) || 1;
    for (const contact of contacts) {
      const firsts: readonly number[] = contact.corners.map((corner) => {
        const first: number = units.push(size, size, size) - 3;
        corners.push({ first, arm: V.subtract(corner, about) });
        return first;
      });
      const shared: boolean = !!contact.normal &&
        !!contact.pull &&
        contact.pull < Infinity &&
        firsts.length > 1;
      const parts: readonly number[] | null = shared
        ? firsts.map(() => units.push(1) - 1)
        : null;
      rows.push(...stateContactRows(contact, firsts, parts, size, true));
      if (contact.share !== null)
        rows.push({
          on: firsts.flatMap((first) => [[first, along.x], [first + 1, along.y], [first + 2, along.z]] as const),
          lower: contact.share * size,
          upper: contact.share * size,
          unit: size,
        });
    }
    for (
      const axis of
      [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }]
    ) {
      const sum = (
        way: (arm: Vector) => Vector,
      ): readonly (readonly [number, number])[] => corners.flatMap(
        ({ first, arm }) => {
          const { x, y, z }: Vector = way(arm);
          return [[first, x], [first + 1, y], [first + 2, z]] as const;
        },
      );
      const pushed: number = V.dot(force, axis);
      const turned: number = twist * V.dot(along, axis);
      rows.push({
        on: sum(() => axis),
        lower: pushed,
        upper: pushed,
        unit: size,
      });
      rows.push({
        on: sum((arm) => V.cross(axis, arm)),
        lower: turned,
        upper: turned,
        unit: size * length,
      });
    }

    const count: number = units.length;
    if (count === 0) return false;
    const entries: [number, number, number][] = [];
    const lower: number[] = [];
    const upper: number[] = [];
    for (let index: number = 0; index < rows.length; ++index) {
      const row: IMassRow = rows[index]!;
      for (const [unknown, factor] of row.on)
        entries.push([index, unknown, (factor * units[unknown]!) / row.unit]);
      lower.push(row.lower / row.unit);
      upper.push(row.upper / row.unit);
    }
    const hessian: Quadratic.IMatrix = compressMassColumns(
      count,
      count,
      units.map((_, unknown) => [unknown, unknown, 0]),
    );
    const constraints: Quadratic.IMatrix = compressMassColumns(
      rows.length,
      count,
      entries,
    );
    let prepared: Quadratic.IPrepared;
    if (
      latest !== null &&
      latest.rows === rows.length &&
      latest.columns === count &&
      sameIndices(latest.hStart, hessian.start) &&
      sameIndices(latest.hIndex, hessian.index) &&
      sameIndices(latest.cStart, constraints.start) &&
      sameIndices(latest.cIndex, constraints.index)
    ) {
      prepared = latest.prepared;
    } else {
      prepared = Quadratic.prepare({ hessian, constraints });
      latest = {
        rows: rows.length,
        columns: count,
        hStart: hessian.start,
        hIndex: hessian.index,
        cStart: constraints.start,
        cIndex: constraints.index,
        prepared,
      };
    }
    const linear: number[] = new Array<number>(count).fill(0);
    const result: Quadratic.IResult = prepared.solve({
      hessian,
      linear,
      constraints,
      lower,
      upper,
    });
    return result.success;
  };
}

function sameIndices(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}
