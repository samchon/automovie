import type { IHumanInteractionMeshStepRow } from "./IHumanInteractionMeshStepRow";
import { humanInteractionMeshStepDot } from "./humanInteractionMeshStepDot";

/**
 * Solve the linear Newton equation with diagonal preconditioning.
 *
 *   Only the row-local nonzero entries of the projected Hessian are kept.
 *
 * @param size The Cartesian dimension.
 * @param rows The current iterate's local scalar terms.
 * @param background The diagonal scale of the undamped deformation, before
 *   contact stiffness.
 * @returns The Newton step, in metres.
 */
export function HumanInteractionMeshStep(
  size: number,
  rows: readonly IHumanInteractionMeshStepRow[],
  background: number,
): Float64Array {
  const residual: Float64Array = new Float64Array(size);
  const accurate: number = Math.sqrt(Number.EPSILON);
  // Only the deformation's translation null space needs a shift. A
  // near-singular element can have an arbitrarily large local curvature
  // without requiring any damping on vertices that do not touch it.
  const shift: number = Math.max(Number.MIN_VALUE, background * accurate);

  // For ordinary interaction meshes (<= 100 joints, size <= 300), direct
  // Cholesky LL^T factorization (Golub & Van Loan §4.2.5 / Eigen LLT) solves
  // stiff quadratic-penalty Newton systems to machine precision regardless of
  // condition number, avoiding diagonal-PCG stagnation at high penalty weights.
  if (size <= DIRECT_LIMIT) {
    const lower: Float64Array = new Float64Array(size * size);
    for (let i: number = 0; i < size; ++i) lower[i * size + i] = shift;
    for (let r: number = 0; r < rows.length; ++r) {
      const row: IHumanInteractionMeshStepRow = rows[r]!;
      const curv: number = row.curvature;
      const slope: number = row.slope;
      const index: readonly number[] = row.index;
      const coef: readonly number[] = row.coef;
      const len: number = index.length;
      for (let i: number = 0; i < len; ++i) {
        const ci: number = index[i]!;
        const di: number = coef[i]!;
        residual[ci]! -= slope * di;
        const cdi: number = curv * di;
        for (let j: number = 0; j < len; ++j) {
          const cj: number = index[j]!;
          if (ci >= cj) lower[ci * size + cj]! += cdi * coef[j]!;
        }
      }
    }
    let factored: boolean = true;
    for (let j: number = 0; j < size; ++j) {
      const jOff: number = j * size;
      let diag: number = lower[jOff + j]!;
      for (let k: number = 0; k < j; ++k) {
        const ljk: number = lower[jOff + k]!;
        diag -= ljk * ljk;
      }
      if (!(diag > 0)) {
        factored = false;
        break;
      }
      const root: number = Math.sqrt(diag);
      lower[jOff + j] = root;
      const invRoot: number = 1 / root;
      for (let i: number = j + 1; i < size; ++i) {
        const iOff: number = i * size;
        let sum: number = lower[iOff + j]!;
        for (let k: number = 0; k < j; ++k)
          sum -= lower[iOff + k]! * lower[jOff + k]!;
        lower[iOff + j] = sum * invRoot;
      }
    }
    if (factored) {
      const y: Float64Array = new Float64Array(size);
      for (let i: number = 0; i < size; ++i) {
        const iOff: number = i * size;
        let sum: number = residual[i]!;
        for (let k: number = 0; k < i; ++k) sum -= lower[iOff + k]! * y[k]!;
        y[i] = sum / lower[iOff + i]!;
      }
      const x: Float64Array = new Float64Array(size);
      for (let i: number = size - 1; i >= 0; --i) {
        let sum: number = y[i]!;
        for (let k: number = i + 1; k < size; ++k)
          sum -= lower[k * size + i]! * x[k]!;
        x[i] = sum / lower[i * size + i]!;
      }
      return x;
    }
    residual.fill(0);
  }

  const diagonal: Float64Array = new Float64Array(size);
  // Pack this iterate's row derivatives in the order of both Jacobian
  // products. Every conjugate direction uses the same sparse structure.
  const offsets: Uint32Array = new Uint32Array(rows.length + 1);
  for (let r: number = 0; r < rows.length; r++)
    offsets[r + 1] = offsets[r]! + rows[r]!.index.length;
  const columns: Uint32Array = new Uint32Array(offsets[rows.length]!);
  const derivatives: Float64Array = new Float64Array(columns.length);
  const curvatures: Float64Array = new Float64Array(rows.length);
  for (let r: number = 0; r < rows.length; r++) {
    const row: IHumanInteractionMeshStepRow = rows[r]!;
    curvatures[r] = row.curvature;
    for (let i: number = 0; i < row.index.length; i++) {
      const column: number = row.index[i]!;
      const derivative: number = row.coef[i]!;
      const entry: number = offsets[r]! + i;
      columns[entry] = column;
      derivatives[entry] = derivative;
      residual[column]! -= row.slope * derivative;
      diagonal[column]! += row.curvature * derivative * derivative;
    }
  }
  const result: Float64Array = new Float64Array(size);
  const direction: Float64Array = new Float64Array(size);
  const product: Float64Array = new Float64Array(size);
  for (let i: number = 0; i < size; i++) {
    diagonal[i]! += shift;
    direction[i] = residual[i]! / diagonal[i]!;
  }
  let prior: number = humanInteractionMeshStepDot(residual, direction);
  const limit: number = Number.EPSILON * prior;
  for (
    let iteration: number = 0;
    iteration < size && prior > limit;
    iteration++
  ) {
    for (let i: number = 0; i < size; i++) product[i] = shift * direction[i]!;
    for (let r: number = 0; r < rows.length; r++) {
      const begin: number = offsets[r]!;
      const end: number = offsets[r + 1]!;
      let scalar: number = 0;
      for (let i: number = begin; i < end; i++)
        scalar += derivatives[i]! * direction[columns[i]!]!;
      scalar *= curvatures[r]!;
      for (let i: number = begin; i < end; i++)
        product[columns[i]!]! += scalar * derivatives[i]!;
    }
    const projected: number = humanInteractionMeshStepDot(direction, product);
    if (projected <= 0) break;
    const gain: number = prior / projected;
    let present: number = 0;
    for (let i: number = 0; i < size; i++) {
      result[i]! += gain * direction[i]!;
      residual[i]! -= gain * product[i]!;
      present += residual[i]! ** 2 / diagonal[i]!;
    }
    const beta: number = present / prior;
    for (let i: number = 0; i < size; i++)
      direction[i] = residual[i]! / diagonal[i]! + beta * direction[i]!;
    prior = present;
  }
  return result;
}

/** Maximum system dimension solved by direct Cholesky LL^T before sparse PCG fallback. */
const DIRECT_LIMIT: number = 300;
