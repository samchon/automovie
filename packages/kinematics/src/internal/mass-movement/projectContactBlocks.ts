import type { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";

import type { IBoundedValues } from "./IBoundedValues";

/**
 * Eliminate each contact before solving the six wrench equations.
 *
 * Two passes of modified Gram-Schmidt give local row bases Q. Applying
 * I - QᵀQ to the wrench rows substitutes the free part of each contact
 * without building a nullspace matrix. Forward substitution gives a
 * particular force, and transposed substitution recovers its multipliers.
 * The caller checks the original matrix, including every dependent row.
 */
export function projectContactBlocks(
  system: IBoundedValues,
  matrix: AutoMovieGeometrySparseQuadratic.IMatrix,
  base: Float64Array,
  targetX: number,
  targetZ: number,
  active: Int8Array,
  fixed: Uint8Array | null,
  previous?: IBasis,
): IProjection {
  const { columns } = matrix;
  const basis = previous && matches(previous, system, active, fixed)
    ? previous
    : prepareBasis(system, matrix, active, fixed);
  const { local, wrench, directions } = basis;
  const x: Float64Array = base.slice();
  if (fixed) {
    x[0] = targetX;
    x[1] = targetZ;
    for (let j: number = 2; j < columns; ++j) if (fixed[j]) x[j] = 0;
  }

  // The second sweep refines the residual using the same triangular factors.
  for (let pass: number = 0; pass < 2; ++pass) {
    correct(local, x, system);
    correct(wrench, x, system);
  }
  const result: IProjection = { basis, x, rows: [], sides: [], bounds: [], dual: [] };
  if (!directions) return result;
  minimizePlace(x, directions, targetX, targetZ);

  const gradient: Float64Array = new Float64Array(columns);
  gradient[0] = x[0]! - targetX;
  gradient[1] = x[1]! - targetZ;
  for (const group of [wrench, local])
    for (let i: number = group.length - 1; i >= 0; --i) {
      const eq: IBasisRow = group[i]!;
      const y: number = -dot(eq.q, gradient, eq.first) / eq.pivot;
      add(gradient, eq.first, eq.coefficients, y);
      result.rows.push(eq.row);
      result.sides.push(eq.side);
      result.bounds.push(boundOf(system, eq));
      result.dual.push(y);
    }
  return result;
}

interface IBasis {
  readonly blocks: IBoundedValues["blocks"];
  readonly sides: Int8Array;
  readonly fixed: Uint8Array | null;
  readonly local: readonly IBasisRow[];
  readonly wrench: readonly IBasisRow[];
  readonly directions: IDirections | null;
}

/** The caller has already checked the ordered matrix and every coefficient. */
function matches(
  basis: IBasis,
  system: IBoundedValues,
  active: Int8Array,
  fixed: Uint8Array | null,
): boolean {
  if (basis.blocks.length !== system.blocks.length) return false;
  for (let i = 0; i < system.blocks.length; ++i) {
    const { first, end, row, limit } = system.blocks[i]!;
    const block = basis.blocks[i]!;
    if (first !== block.first || end !== block.end ||
        row !== block.row || limit !== block.limit) return false;
  }
  if ((fixed === null) !== (basis.fixed === null)) return false;
  if (fixed && basis.fixed)
    for (let j = 2; j < fixed.length; ++j)
      if (fixed[j] !== basis.fixed[j]) return false;
  for (let r = 0; r < active.length; ++r)
    if (basis.sides[r] !== (system.lower[r] === system.upper[r] ? 2 : active[r]))
      return false;
  return true;
}

function prepareBasis(
  system: IBoundedValues,
  matrix: AutoMovieGeometrySparseQuadratic.IMatrix,
  active: Int8Array,
  fixed: Uint8Array | null,
): IBasis {
  const { rows, columns, start, index, value } = matrix;
  const equations: (IEquation | undefined)[] = new Array(rows);
  const local: IBasisRow[] = [];
  const wrench: IBasisRow[] = [];
  const sides = new Int8Array(active);

  function collect(
    row: number,
    limit: number,
    first: number,
    end: number,
  ): void {
    for (let r: number = row; r < limit; ++r) {
      const lo: number = system.lower[r]!;
      const hi: number = system.upper[r]!;
      const side: -1 | 0 | 1 = lo === hi ? 0 : active[r] === 1 ? 1 : -1;
      if (lo !== hi && !active[r]) continue;
      if (lo === hi) sides[r] = 2;
      equations[r] = {
        row: r, side,
        first, coefficients: new Float64Array(end - first),
      };
    }
  }
  for (const { row, limit, first, end } of system.blocks)
    collect(row, limit, first, end);
  collect(rows - 6, rows, 0, columns);
  for (let j: number = 0; j < columns; ++j) {
    if (fixed?.[j] && j >= 2) continue;
    for (let at: number = start[j]!; at < start[j + 1]!; ++at) {
      const eq: IEquation | undefined = equations[index[at]!]!;
      if (eq) eq.coefficients[j - eq.first] = value[at]!;
    }
  }

  for (const { row, limit, first, end } of system.blocks) {
    const block: IBasisRow[] = [];
    // Equalities take precedence over redundant active facets.
    for (let pass: number = 0; pass < 2; ++pass) {
      for (let r: number = row; r < limit && block.length < end - first; ++r) {
        const eq: IEquation | undefined = equations[r];
        if (eq && (eq.side === 0) === (pass === 0))
          extend(eq, block, null, false);
      }
    }
    for (const eq of block) local.push(eq);
  }
  for (let r: number = rows - 6; r < rows; ++r)
    extend(equations[r]!, wrench, local, fixed !== null);

  return {
    blocks: system.blocks,
    sides,
    fixed: fixed && new Uint8Array(fixed),
    local,
    wrench,
    directions: fixed ? null : placeDirections(columns, wrench),
  };
}

interface IEquation {
  readonly row: number;
  readonly side: -1 | 0 | 1;
  readonly first: number;
  readonly coefficients: Float64Array;
}

interface IBasisRow extends IEquation {
  readonly q: Float64Array;
  readonly pivot: number;
}

interface IProjection {
  readonly basis: IBasis;
  readonly x: Float64Array;
  readonly rows: number[];
  readonly sides: (-1 | 0 | 1)[];
  readonly bounds: number[];
  readonly dual: number[];
}

function boundOf(system: IBoundedValues, eq: IEquation): number {
  return (eq.side === 1 ? system.upper : system.lower)[eq.row]!;
}

function correct(
  basis: readonly IBasisRow[],
  x: Float64Array,
  system: IBoundedValues,
): void {
  for (const eq of basis) {
    const { first, coefficients, q, pivot } = eq;
    const error: number = boundOf(system, eq) - dot(coefficients, x, first);
    add(x, first, q, error / pivot);
  }
}

function extend(
  eq: IEquation,
  basis: IBasisRow[],
  local: readonly IBasisRow[] | null,
  fixedPlace: boolean,
): void {
  const q: Float64Array = eq.coefficients.slice();
  if (fixedPlace) {
    q[1] = 0;
    q[0] = 0;
  }
  let scale: number = 0;
  for (let j: number = 0; j < q.length; ++j)
    scale = Math.max(scale, Math.abs(q[j]!));
  if (scale === 0) return;
  for (let j: number = 0; j < q.length; ++j) q[j] = q[j]! / scale;
  const norm: number = Math.sqrt(dot(q, q, 0));
  for (let pass: number = 0; pass < 2; ++pass) {
    if (local) remove(q, local, 0);
    remove(q, basis, eq.first);
  }
  const rem: number = Math.sqrt(dot(q, q, 0));
  // Same relative rank floor for local constraints and the reduced wrench.
  if (rem > 1e-9 * norm) {
    for (let j: number = 0; j < q.length; ++j) q[j] = q[j]! / rem;
    const pivot: number = dot(q, eq.coefficients, 0);
    if (pivot > 0) basis.push({ ...eq, q, pivot });
  }
}

function remove(
  vector: Float64Array,
  basis: readonly IBasisRow[],
  origin: number,
): void {
  for (const { q, first } of basis) {
    const at: number = first - origin;
    const factor: number = dot(q, vector, at);
    if (factor !== 0) add(vector, at, q, -factor);
  }
}

function dot(a: Float64Array, b: Float64Array, offset: number): number {
  let sum: number = 0;
  for (let j: number = 0; j < a.length; ++j) sum += a[j]! * b[offset + j]!;
  return sum;
}

function add(
  x: Float64Array,
  offset: number,
  q: Float64Array,
  scale: number,
): void {
  for (let j: number = 0; j < q.length; ++j)
    x[offset + j] = x[offset + j]! + scale * q[j]!;
}

interface IDirections {
  readonly u0: Float64Array;
  readonly u1: Float64Array;
  readonly det: number;
}

/** Columns of the linear response to the two place coordinates on this face. */
function placeDirections(n: number, wrench: readonly IBasisRow[]): IDirections {
  const u0: Float64Array = new Float64Array(n);
  const u1: Float64Array = new Float64Array(n);
  u0[0] = 1;
  u1[1] = 1;
  for (let pass: number = 0; pass < 2; ++pass) {
    remove(u0, wrench, 0);
    remove(u1, wrench, 0);
  }
  const u00: number = u0[0]!;
  const u01: number = u0[1]!;
  const u11: number = u1[1]!;
  return { u0, u1, det: u00 * u11 - u01 * u01 };
}

/** Apply the current residual without changing the previous force nullspace. */
function minimizePlace(
  x: Float64Array,
  { u0, u1, det }: IDirections,
  targetX: number,
  targetZ: number,
): void {
  const n: number = x.length;
  const u00: number = u0[0]!;
  const u01: number = u0[1]!;
  const u11: number = u1[1]!;
  const rx: number = targetX - x[0]!;
  const rz: number = targetZ - x[1]!;
  // Dimensionless Gram determinant floor (1e-12 on unit-norm projected basis `u0, u1`) separating rank-2 faces from rank-1/0 edges/vertices.
  if (det > 1e-12) {
    const a0: number = (u11 * rx - u01 * rz) / det;
    const a1: number = (-u01 * rx + u00 * rz) / det;
    for (let col: number = 0; col < n; ++col)
      x[col] = x[col]! + a0 * u0[col]! + a1 * u1[col]!;
  } else {
    // Rank 1 (support edge) or rank 0 (support vertex); dimensionless 1e-12 squared-norm floor guards division.
    const w: Float64Array = u00 >= u11 ? u0 : u1;
    const denom: number = w[0]! * w[0]! + w[1]! * w[1]!;
    if (denom > 1e-12) {
      const gamma: number = (w[0]! * rx + w[1]! * rz) / denom;
      for (let col: number = 0; col < n; ++col)
        x[col] = x[col]! + gamma * w[col]!;
    }
  }
}
