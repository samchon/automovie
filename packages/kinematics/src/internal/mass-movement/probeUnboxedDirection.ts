import { AutoMovieGeometrySparseQuadratic as Quadratic } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSystem } from "./IBoundedSystem";
import type { IMassCscPlan } from "./IMassCscPlan";
import { buildBoundedSystem } from "./buildBoundedSystem";
import { prepareMassCsc } from "./prepareMassCsc";

/**
 * Probe a list of level directions WITHOUT artificial `±OPEN` box bounds (`farthest = Infinity`)
 * on a known-nonempty support polyhedron to certify whether each clipped box side is genuinely
 * unbounded or actually has a finite extreme point beyond the initial box.
 *
 * Uses a strongly-convex minimum-norm recession-cone QP (`min 0.5 ||r||^2` subject to `r` in the
 * homogeneous recession cone and `dx * r_0 + dz * r_1 = 1`) before calling any unboxed LP:
 * - If a recession ray `r` solves and passes direct algebraic verification on the original matrix,
 *   then `y_0 + t r` remains feasible for all `t >= 0` with `d . (x, z) -> +Infinity`, proving
 *   `{ type: "unbounded" }` without relying on unbounded LP dual-infeasibility convergence.
 * - If the recession-cone QP is infeasible, no positive ray exists along `(dx, dz)`, so the
 *   unboxed directional LP is guaranteed finite and returns `{ type: "finite", x, z }`.
 *
 * @reference [R. T. Rockafellar, Convex Analysis (Princeton University Press, 1970), Theorem 8.3]: recession-cone ray characterization of unbounded directions of a nonempty convex polyhedron.
 */
export function probeUnboxedDirection(
  question: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
  about: Vector,
  length: number,
  directions: readonly (readonly [x: number, z: number])[],
): readonly (
  | { readonly type: "finite"; readonly x: number; readonly z: number }
  | { readonly type: "unbounded" }
  | { readonly type: "stalled" }
)[] {
  if (directions.length === 0) return [];
  const system: IBoundedSystem | null = buildBoundedSystem(
    question,
    about,
    length,
    Infinity,
  );
  if (system === null) return directions.map(() => ({ type: "stalled" }));
  const count: number = system.columns;

  // Build recession-cone CSC with one appended progress row `dx * r_0 + dz * r_1 = 1`.
  const recRows: number = system.rows + 1;
  const recEntryCount: number = system.entryCount + 2;
  const recEntryRows: Int32Array = new Int32Array(recEntryCount);
  const recEntryCols: Int32Array = new Int32Array(recEntryCount);
  const recEntryVals: Float64Array = new Float64Array(recEntryCount);
  recEntryRows.set(system.entryRows.subarray(0, system.entryCount));
  recEntryCols.set(system.entryCols.subarray(0, system.entryCount));
  recEntryVals.set(system.entryVals.subarray(0, system.entryCount));
  recEntryRows[system.entryCount] = system.rows;
  recEntryCols[system.entryCount] = 0;
  recEntryVals[system.entryCount] = 1;
  recEntryRows[system.entryCount + 1] = system.rows;
  recEntryCols[system.entryCount + 1] = 1;
  recEntryVals[system.entryCount + 1] = 1;

  const recLower: number[] = new Array<number>(recRows);
  const recUpper: number[] = new Array<number>(recRows);
  for (let r: number = 0; r < system.rows; ++r) {
    const lo: number = system.lower[r]!;
    const hi: number = system.upper[r]!;
    recLower[r] = lo > -Infinity ? 0 : -Infinity;
    recUpper[r] = hi < Infinity ? 0 : Infinity;
  }
  recLower[system.rows] = 1;
  recUpper[system.rows] = 1;

  const idStart: number[] = new Array<number>(count + 1);
  const idIndex: number[] = new Array<number>(count);
  const idValue: number[] = new Array<number>(count).fill(1);
  for (let col: number = 0; col < count; ++col) {
    idStart[col] = col;
    idIndex[col] = col;
  }
  idStart[count] = count;
  const idHessian: Quadratic.IMatrix = {
    rows: count,
    columns: count,
    start: idStart,
    index: idIndex,
    value: idValue,
  };
  const recCsc: IMassCscPlan = prepareMassCsc(
    recRows,
    count,
    recEntryRows,
    recEntryCols,
    recEntryVals,
    recEntryCount,
  );
  const recPrepared: Quadratic.IPrepared = Quadratic.prepare({
    hessian: idHessian,
    constraints: recCsc.matrix,
  });
  const zeroLinear: number[] = new Array<number>(count).fill(0);

  // Lazily prepare the unboxed directional LP only if at least one direction is not a recession ray.
  let lpPrepared: Quadratic.IPrepared | null = null;
  let lpHessian: Quadratic.IMatrix | null = null;
  let lpMatrix: Quadratic.IMatrix | null = null;
  const lpLinear: number[] = new Array<number>(count).fill(0);
  const ensureLp = (): void => {
    if (lpPrepared !== null) return;
    const zStart: number[] = new Array<number>(count + 1);
    const zIndex: number[] = new Array<number>(count);
    const zValue: number[] = new Array<number>(count).fill(0);
    for (let col: number = 0; col < count; ++col) {
      zStart[col] = col;
      zIndex[col] = col;
    }
    zStart[count] = count;
    lpHessian = { rows: count, columns: count, start: zStart, index: zIndex, value: zValue };
    lpMatrix = prepareMassCsc(
      system.rows,
      count,
      system.entryRows,
      system.entryCols,
      system.entryVals,
      system.entryCount,
    ).matrix;
    lpPrepared = Quadratic.prepare({ hessian: lpHessian, constraints: lpMatrix });
  };

  const { units, lower, upper } = system;
  return directions.map(([dx, dz]) => {
    recEntryVals[system.entryCount] = dx;
    recEntryVals[system.entryCount + 1] = dz;
    recCsc.fill(recEntryVals, recEntryCount);
    const recResult: Quadratic.IResult = recPrepared.solve({
      hessian: idHessian,
      linear: zeroLinear,
      constraints: recCsc.matrix,
      lower: recLower,
      upper: recUpper,
    });
    if (
      recResult.success &&
      verifyRecessionRay(recCsc.matrix, recResult.value.x, recLower, recUpper, system.rows, dx, dz)
    )
      return { type: "unbounded" };

    ensureLp();
    lpLinear[0] = -dx;
    lpLinear[1] = -dz;
    const result: Quadratic.IResult = lpPrepared!.solve({
      hessian: lpHessian!,
      linear: lpLinear,
      constraints: lpMatrix!,
      lower,
      upper,
    });
    if (!result.success) {
      const unbounded: boolean = result.errors.some(
        ({ quadraticStatus }) => quadraticStatus === "unbounded",
      );
      return unbounded ? { type: "unbounded" } : { type: "stalled" };
    }
    const raw: readonly number[] = result.value.x;
    const xPos: number = raw[0]! * units[0]!;
    const zPos: number = raw[1]! * units[1]!;
    if (!(Math.abs(xPos) < Infinity) || !(Math.abs(zPos) < Infinity))
      return { type: "stalled" };
    return { type: "finite", x: xPos, z: zPos };
  });
}

/**
 * Algebraically verify that `r` belongs to the homogeneous recession cone and advances `dx*r_0 + dz*r_1 = 1`.
 */
function verifyRecessionRay(
  matrix: Quadratic.IMatrix,
  r: readonly number[],
  recLower: readonly number[],
  recUpper: readonly number[],
  origRows: number,
  dx: number,
  dz: number,
): boolean {
  const ar: Float64Array = new Float64Array(origRows);
  const rowNormSq: Float64Array = new Float64Array(origRows);
  let rNormSq: number = 0;
  const { start, index, value } = matrix;
  for (let col: number = 0; col < matrix.columns; ++col) {
    const rVal: number = r[col]!;
    if (!(Math.abs(rVal) < Infinity)) return false;
    rNormSq += rVal * rVal;
    for (let at: number = start[col]!; at < start[col + 1]!; ++at) {
      const row: number = index[at]!;
      if (row >= origRows) continue;
      const a: number = value[at]!;
      rowNormSq[row] = rowNormSq[row]! + a * a;
      if (rVal !== 0) ar[row] = ar[row]! + a * rVal;
    }
  }
  const progress: number = dx * r[0]! + dz * r[1]!;
  if (!(Math.abs(progress - 1) <= RAY_TOL)) return false;
  const rScale: number = Math.max(1, Math.sqrt(rNormSq));
  for (let row: number = 0; row < origRows; ++row) {
    const v: number = ar[row]!;
    const lo: number = recLower[row]!;
    const hi: number = recUpper[row]!;
    const rowNorm: number = Math.sqrt(rowNormSq[row]!);
    if (rowNorm === 0) continue;
    if (rowNorm <= 1e-12) {
      if (rowNorm > 1e-14) return false;
      continue;
    }
    const tol: number = RAY_TOL * rowNorm * rScale;
    if (!(v >= lo - tol && v <= hi + tol)) return false;
  }
  return true;
}

/** Relative residual tolerance for certifying an exact recession ray (dimensionless). */
const RAY_TOL: number = 1e-7;
