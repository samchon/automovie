import {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieVector3,
  type IAutoMovieAngleRange,
  type IAutoMovieBinary64Dyadic,
  type IAutoMovieClosestSegmentPoints,
  type IAutoMovieColor,
  type IAutoMovieCreateQuadraticFactor,
  type IAutoMovieCreateQuadraticMemory,
  type IAutoMovieFitRigidMeshTransform,
  type IAutoMovieHullEdge,
  type IAutoMovieJacobianCofactor,
  type IAutoMovieMeasureQuadraticState,
  type IAutoMovieQrDesignBudget,
  type IAutoMovieQrDesignReduction,
  type IAutoMovieQuadraticConicProgram,
  type IAutoMovieQuadraticConstraintBasis,
  type IAutoMovieQuadraticPolishingResult,
  type IAutoMovieQuadraticRefinementInterval,
  type IAutoMovieQuadraticRefinementNativeCall,
  type IAutoMovieQuadraticRefinementOptions,
  type IAutoMovieQuadraticRefinementResult,
  type IAutoMovieQuadraticRow,
  type IAutoMovieQuadraticState,
  type IAutoMovieQuadraticWorkingSetStep,
  type IAutoMovieQuaternion,
  type IAutoMovieResolvedPhysicalVertices,
  type IAutoMovieRigidTransformVelocity,
  type IAutoMovieRootSearch,
  type IAutoMovieRootSearchEvaluation,
  type IAutoMovieRootSearchLimit,
  type IAutoMovieRootSearchSuccess,
  type IAutoMovieSimplexAtom,
  type IAutoMovieSimplexBudget,
  type IAutoMovieSimplexMinimum,
  type IAutoMovieSingularDecomposition,
  type IAutoMovieSingularMatrixBudget,
  type IAutoMovieSolveBoundedDisplacement,
  type IAutoMovieSolveHalfPlaneProgram,
  type IAutoMovieSolveQuadraticKernel,
  type IAutoMovieSolveQuadraticProgram,
  type IAutoMovieSubjectBox,
  type IAutoMovieSwingTwistResult,
  type IAutoMovieTetrahedralizedMesh,
  type IAutoMovieTransform,
  type IAutoMovieViolationCollector,
  type IAutoMovieWeldMeshVertices,
} from "@automovie/interface";

import { AutoMovieEngineMeshWeldGrid } from "../constants/AutoMovieEngineMeshWeldGrid";
import { AutoMovieEngineQuadraticInfinity } from "../constants/AutoMovieEngineQuadraticInfinity";
import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEnginePlanarHull } from "./AutoMovieEnginePlanarHull";
import { AutoMovieEngineQuaternion } from "./AutoMovieEngineQuaternion";
import { AutoMovieEngineQuaternionNlerpDotThreshold } from "./AutoMovieEngineQuaternionNlerpDotThreshold";
import { AutoMovieEngineVector3 } from "./AutoMovieEngineVector3";
import { AutoMovieEngineMathDelaunay } from "./internal/AutoMovieEngineMathDelaunay";
import { AutoMovieEngineMathPinnedElastica } from "./internal/AutoMovieEngineMathPinnedElastica";
import { MotionKeyFraction } from "./internal/MotionKeyFraction";
import { closestSegmentDistanceSquared } from "./internal/closestSegmentDistanceSquared";
import { equilibrateQuadraticCoefficients } from "./internal/equilibrateQuadraticCoefficients";
import { overflowsBinary64 as isBinary64Overflow } from "./internal/overflowsBinary64";
import { pointSegmentParameter } from "./internal/pointSegmentParameter";
import { prepareDenseSolver } from "./internal/prepareDenseSolver";
import { prepareShortestArcFrom } from "./internal/prepareShortestArcFrom";
import { prepareSplitSwingTwist } from "./internal/prepareSplitSwingTwist";
import { prepareSwingTwistProjection } from "./internal/prepareSwingTwistProjection";
import { readBasisQuaternion } from "./internal/readBasisQuaternion";
import { shortestArcBetween } from "./internal/shortestArcBetween";
import { solveClosestSegmentParameters } from "./internal/solveClosestSegmentParameters";
import { solveDenseSystem } from "./internal/solveDenseSystem";
import { solveUnitPolynomialRoots } from "./internal/solveUnitPolynomialRoots";
import { srgbHexChannel } from "./internal/srgbHexChannel";

type QuadraticData = equilibrateQuadraticCoefficients.IQuadraticData;
type QuadraticEdge = equilibrateQuadraticCoefficients.IQuadraticEdge;

// The private word cell follows double-bits (02e179f4, double.js).
// No callback runs between writing the input and reading the result.
let adjacentFloat64Bits: DataView | undefined;

/** Public operations for Auto Movie Engine Math. */
export namespace AutoMovieEngineMath {
  /**
   * Evaluates the zeroth-order modified Bessel function of the first kind for a
   * Kaiser window.
   *
   * Sums the power series `誇 ((x / 2)^k / k!)짼` until a term falls below
   * `1e-21` of the sum. It suits the bounded finite arguments of Kaiser window
   * design, `棺 ??1 ??r짼)` with `棺 ??0`. Callers keep their own window, cutoff
   * and normalization.
   *
   * @param x Finite argument.
   * @returns `I?(x)`.
   */
  export function kaiserBesselI0(x: number): number {
    let sum: number = 1;
    let term: number = 1;
    for (let k: number = 1; term > sum * 1e-21; ++k) {
      term *= (x / (2 * k)) * (x / (2 * k));
      sum += term;
    }
    return sum;
  }

  /**
   * Add a product to one interleaved twofold accumulator: high at 2_index and
   * low at 2_index+1. The caller owns complete storage and initializes both
   * parts. Ogita, Rump and Oishi (2005), algorithms 3.1, 3.3 and 5.3, derive
   * the TwoSum/TwoProduct correction used here:
   * https://www.tuhh.de/ti3/paper/rump/OgRuOi05.pdf
   *
   * Binary64 splitting retains product rounding error and TwoSum retains
   * addition rounding error. Exact power-of-two transfers prevent splitter
   * overflow; a large product is scaled before the error calculation. Without
   * underflow the product decomposition is exact; underflow retains the paper's
   * absolute-error limitation. Nonfinite arithmetic propagates to the numerical
   * owner's refusal. This improves evaluation of the same coefficients, never
   * their objective, constraint, stabilization or convergence tolerances.
   */
  export function addQuadraticProduct(
    target: Float64Array,
    index: number,
    a: number,
    b: number,
  ): void {
    const product: number = a * b;
    let left: number = a;
    let right: number = b;
    let base: number = product;
    let scale: number = 1;

    // Keep the high-part product below overflow even when the final product is finite.
    if (Math.abs(product) > 2 ** 1020) {
      left *= 2 ** -4;
      base *= 2 ** -4;
      scale = 2 ** 4;
    }

    // Reciprocal transfers preserve the product while bounding both splitter inputs.
    if (Math.abs(left) > 2 ** 996) {
      left *= 2 ** -28;
      right *= 2 ** 28;
    } else if (Math.abs(right) > 2 ** 996) {
      right *= 2 ** -28;
      left *= 2 ** 28;
    }
    const splitLeft: number = (2 ** 27 + 1) * left;
    const splitRight: number = (2 ** 27 + 1) * right;
    const leftHigh: number = splitLeft - (splitLeft - left);
    const rightHigh: number = splitRight - (splitRight - right);
    const leftLow: number = left - leftHigh;
    const rightLow: number = right - rightHigh;
    const productError: number =
      (leftLow * rightLow -
        (base -
          leftHigh * rightHigh -
          leftLow * rightHigh -
          leftHigh * rightLow)) *
      scale;
    const high: number = target[2 * index]!;
    const sum: number = high + product;
    const virtual: number = sum - high;
    const sumError: number = high - (sum - virtual) + (product - virtual);
    target[2 * index] = sum;
    target[2 * index + 1] += sumError + productError;
  }

  /**
   * Add an offset on a positive cyclic domain without perturbing an ordinary
   * phase when the offset is zero or a whole period.
   *
   * Normalizing both operands before their sum prevents a neutral elapsed/start
   * offset from enlarging an already-normalized phase and introducing another
   * wrapping error.
   *
   * Finite operands and a finite positive period are caller premises. An
   * overflowing sum of normalized operands is reduced by subtracting the
   * remaining period instead; ordinary representable sums retain their existing
   * expression order. Results retain binary64 rounding.
   */
  export function addPositiveModulo(
    value: number,
    offset: number,
    period: number,
  ): number {
    const left: number = positiveModulo(value, period);
    const right: number = positiveModulo(offset, period);
    // The sum overflows exactly when right exceeds the room above left.
    const overflows: boolean = right > Number.MAX_VALUE - left;
    return positiveModulo(
      overflows ? left - (period - right) : left + right,
      period,
    );
  }

  /**
   * The binary64 number adjacent to a finite value, one unit in the last place
   * toward positive or negative infinity.
   *
   * Callers widen a rounded result outward by one representable step so a
   * computed bound encloses the exact one, as interval and enclosure code does
   * after a rounded subtraction or division; no spatial tolerance or unit is
   * involved. Zero of either sign steps to the signed smallest subnormal, and a
   * smallest subnormal stepping toward zero returns a zero carrying its sign.
   *
   * @param value Finite value to step from; either infinity throws.
   * @param upper True for the neighbour toward positive infinity, false for the
   *   one toward negative infinity.
   * @returns The adjacent finite value. Stepping beyond `Number.MAX_VALUE` in
   *   either direction throws instead of returning an infinity.
   */
  export function adjacentFloat64(value: number, upper: boolean): number {
    // A rounded operand that already overflowed has no adjacent finite value.
    if (AutoMovieEngineMath.overflowsBinary64(value))
      throw new Error("Adjacent binary64 needs a representable value.");
    if (value === 0) return upper ? Number.MIN_VALUE : -Number.MIN_VALUE;
    adjacentFloat64Bits ??= new DataView(new ArrayBuffer(8));
    const bits: DataView = adjacentFloat64Bits;
    bits.setFloat64(0, value);
    const high: number = bits.getUint32(0);
    const low: number = bits.getUint32(4);
    if (value > 0 === upper) {
      bits.setUint32(0, high + (low === 0xffffffff ? 1 : 0));
      bits.setUint32(4, low + 1);
    } else {
      bits.setUint32(0, high - (low === 0 ? 1 : 0));
      bits.setUint32(4, low - 1);
    }
    const result: number = bits.getFloat64(0);
    if (AutoMovieEngineMath.overflowsBinary64(result))
      throw new Error(
        "Adjacent binary64 beyond the largest finite magnitude is an overflowing infinity.",
      );
    return result;
  }

  /**
   * Check explicit diagonal-program admission rules without building its sparse
   * matrix.
   *
   * The bounded displacement and underwear-surface working-set callers admit
   * the whole program before restricting it; assembly and original-coordinate
   * refinement share this admission. Inactive malformed rows cannot evade the
   * check. This does not solve the program or prove its feasibility,
   * convergence, conditioning or post-transform geometry.
   *
   * The program needs one through 2^31-1 variables, at most 2^31-1 rows,
   * complete diagonal/linear/optional initial vectors, a nonnegative diagonal
   * and equally sized row weights/indices. Indices must be unique in-range
   * integers and nullable inclusive bounds must be ordered. Each supplied
   * coefficient or nonnull endpoint is finite with magnitude strictly below the
   * numerical 1e30 infinity sentinel; exact zero coefficients remain
   * unchanged.
   *
   * Array containers and row shape are typed caller premises. Indexed reads
   * refuse resident holes, and explicit rule failures throw before matrix
   * assembly without changing inputs. Int32 dimensions do not prove aggregate
   * CSC-entry, factor-fill or TypeScript workspace capacity: the duplicate
   * marker or later numerical storage can still fail to allocate, and host
   * allocation or malformed-container errors need not have a named rule
   * message.
   *
   * @param input Program to check; it is only read.
   */
  export function admitQuadraticProgram(
    input: [IAutoMovieSolveQuadraticProgram.IInput][0],
  ): void {
    const variables: number = input.diagonal.length;
    if (
      variables === 0 ||
      variables > 0x7fffffff ||
      input.rows.length > 0x7fffffff
    )
      throw new Error(
        "Quadratic program needs positive int32 variable dimensions.",
      );
    admitQuadraticVector(input.diagonal, variables);
    admitQuadraticVector(input.linear, variables);
    if (input.initial !== undefined)
      admitQuadraticVector(input.initial, variables);
    for (let at: number = 0; at < variables; at++)
      if (input.diagonal[at]! < 0)
        throw new Error("Quadratic diagonal must be nonnegative.");
    // The last row that used each variable, so a repeated index inside one row
    // is found without a per-row set.
    const lastRow: Int32Array = new Int32Array(variables).fill(-1);
    for (let i: number = 0; i < input.rows.length; i++) {
      const row: IAutoMovieQuadraticRow = input.rows[i]!;
      admitQuadraticVector(row.weights, row.indices.length);
      for (let j: number = 0; j < row.indices.length; j++) {
        const id: number = row.indices[j]!;
        if (id < 0 || id >= variables || lastRow[id] === i)
          throw new Error(
            "Quadratic row needs unique in-range integer indices.",
          );
        lastRow[id] = i;
      }
      const lower: number =
        row.lower === null ? -Infinity : admitQuadraticScalar(row.lower);
      const upper: number =
        row.upper === null ? Infinity : admitQuadraticScalar(row.upper);
      if (lower > upper)
        throw new Error("Quadratic interval bounds must be ordered.");
    }
  }

  /**
   * Admits a sparse-row quadratic program and lays its constraint matrix out in
   * the compressed sparse column form the engine numerical kernel reads.
   *
   * Admission is `admitQuadraticProgram`, so an inadmissible program throws
   * before anything is built. Column `c` holds its nonzeros at `columns[c]` up
   * to `columns[c + 1]`, in ascending row order, and a weight of exactly zero
   * is kept as an explicit entry. A null row endpoint becomes
   * `-AutoMovieEngineQuadraticInfinity` or `AutoMovieEngineQuadraticInfinity`,
   * the kernel's unbounded sentinel.
   *
   * @param input Program in sparse-row form; it is only read.
   * @returns Kernel input whose `columns`, `rowIndices`, `values`, `lower` and
   *   `upper` are new arrays, while `diagonal`, `linear` and `initial` are the
   *   caller's own arrays, so mutating them later changes the assembled
   *   program.
   */
  export function assembleQuadraticProgram(
    input: IAutoMovieSolveQuadraticProgram.IInput,
  ): ISparseQuadraticProgram {
    AutoMovieEngineMath.admitQuadraticProgram(input);
    const variables: number = input.diagonal.length;
    const count: number = input.rows.length;
    const columns: number[] = new Array<number>(variables + 1).fill(0);
    for (const row of input.rows)
      for (const id of row.indices) columns[id + 1]++;
    for (let column: number = 0; column < variables; column++)
      columns[column + 1] += columns[column];
    const nonzeros: number = columns[variables]!;
    const cursor: number[] = columns.slice(0, variables);
    const rowIndices: number[] = new Array<number>(nonzeros);
    const values: number[] = new Array<number>(nonzeros);
    const lower: number[] = new Array<number>(count);
    const upper: number[] = new Array<number>(count);
    for (let i: number = 0; i < count; i++) {
      const row: IAutoMovieQuadraticRow = input.rows[i]!;
      for (let j: number = 0; j < row.indices.length; j++) {
        const at: number = cursor[row.indices[j]]++;
        rowIndices[at] = i;
        values[at] = row.weights[j]!;
      }
      lower[i] = row.lower ?? -AutoMovieEngineQuadraticInfinity;
      upper[i] = row.upper ?? AutoMovieEngineQuadraticInfinity;
    }
    return {
      diagonal: input.diagonal,
      linear: input.linear,
      columns,
      rowIndices,
      values,
      lower,
      upper,
      initial: input.initial,
    };
  }

  /**
   * A quadratic program in compressed sparse column form: minimise
   * 1/2 x' diag(d) x + c' x subject to lower <= A x <= upper.
   */
  export interface ISparseQuadraticProgram {
    /** The objective's diagonal d. */
    diagonal: readonly number[];

    /** The objective's linear term c. */
    linear: readonly number[];

    /** Each column's start offset into rowIndices and values, then the end. */
    columns: readonly number[];

    /** Each stored entry's row of A. */
    rowIndices: readonly number[];

    /** Each stored entry's value of A. */
    values: readonly number[];

    /** Each row's lower bound. */
    lower: readonly number[];

    /** Each row's upper bound. */
    upper: readonly number[];

    /** A warm-start point x; absent, the solver starts cold. */
    initial?: readonly number[];
  }

  /**
   * The assignment of rows to distinct columns of least total cost: the
   * Hungarian method (Kuhn 1955) in its shortest-augmenting-path form, for a
   * rectangular cost table with no more rows than columns.
   *
   * Row `i` is given column `result[i]`; no two rows share a column, and the
   * sum of `cost[i][result[i]]` is the least any such assignment reaches. Ties
   * are broken by the scan order of rows and columns, so the same table always
   * gives the same assignment.
   *
   * @param cost The cost of giving each row each column: `rows` arrays of
   *   `columns` finite numbers, `rows <= columns`.
   * @returns The column of each row.
   * @throws {Error} When the table is ragged or has more rows than columns: a
   *   caller's defect. Also when finite costs are so far apart that the
   *   potentials' reduced costs overflow binary64 (differences beyond the
   *   largest double), which the shortest-path search cannot order.
   */
  export function assignMinimumCost(
    cost: readonly (readonly number[])[],
  ): number[] {
    const n: number = cost.length;
    if (n === 0) return [];
    const m: number = cost[0]!.length;
    if (n > m)
      throw new Error(
        `assignAutoMovieMinimumCost: ${n} rows cannot take distinct columns of ${m}`,
      );
    cost.forEach((row: readonly number[], i: number): void => {
      if (row.length !== m)
        throw new Error(
          `assignAutoMovieMinimumCost: row ${i} has ${row.length} columns, ${m} expected`,
        );
    });

    // Potentials u (rows) and v (columns), 1-based with column 0 the virtual start; way[j] is the column before j on the path.
    const u: number[] = new Array<number>(n + 1).fill(0);
    const v: number[] = new Array<number>(m + 1).fill(0);
    const owner: number[] = new Array<number>(m + 1).fill(0);
    const way: number[] = new Array<number>(m + 1).fill(0);
    for (let i: number = 1; i <= n; ++i) {
      owner[0] = i;
      let j0: number = 0;
      const least: number[] = new Array<number>(m + 1).fill(Infinity);
      const used: boolean[] = new Array<boolean>(m + 1).fill(false);

      // Grow the shortest-path tree in reduced costs until a free column is reached.
      do {
        used[j0] = true;
        const i0: number = owner[j0]!;
        let delta: number = Infinity;
        let j1: number = 0;
        for (let j: number = 1; j <= m; ++j) {
          if (used[j]) continue;
          const reduced: number = admitReducedCost(
            admitReducedCost(cost[i0 - 1]![j - 1]! - u[i0]!) - v[j]!,
          );
          if (reduced < least[j]!) {
            least[j] = reduced;
            way[j] = j0;
          }
          if (least[j]! < delta) {
            delta = least[j]!;
            j1 = j;
          }
        }

        // At most i <= rows <= columns columns are used here, so an unused one
        // always exists, and finite reduced costs give it a finite delta.
        for (let j: number = 0; j <= m; ++j)
          if (used[j]) {
            u[owner[j]!] = admitReducedCost(u[owner[j]!]! + delta);
            v[j] = admitReducedCost(v[j]! - delta);
          } else least[j] = admitReducedCost(least[j]! - delta);
        j0 = j1;
      } while (owner[j0] !== 0);

      // Flip the matching along the path back to the start.
      do {
        const j1: number = way[j0]!;
        owner[j0] = owner[j1]!;
        j0 = j1;
      } while (j0 !== 0);
    }
    const result: number[] = new Array<number>(n).fill(-1);
    for (let j: number = 1; j <= m; ++j)
      if (owner[j] !== 0) result[owner[j]! - 1] = j - 1;
    return result;
  }

  /**
   * The boundary of a yes-or-no condition between two arguments, the condition
   * holding at one and not at the other, by bisection.
   *
   * Each step reads the condition at the bracket's midpoint and keeps the half
   * whose ends still disagree, so the bracket halves on every step and the
   * boundary never leaves it. Where the condition is the sign of a continuous
   * function, `bracketedRoot` finds the crossing in fewer evaluations; this is
   * for a condition that has no value to interpolate, or whose value jumps (one
   * shape left as another is met), where a chord would misread it. The ends are
   * the caller's to have read: neither is evaluated here.
   *
   * @param holds The condition.
   * @param low The end where the condition holds; it may lie either side of
   *   `high`.
   * @param high The end where it does not.
   * @param tolerance The bracket width at which the search stops, in the
   *   argument's unit; positive. A tolerance finer than the spacing of doubles
   *   at the boundary stops at two adjacent doubles instead, the finest bracket
   *   the arithmetic holds.
   * @param end Which side of the final bracket to return. The default is
   *   the end where the condition does not hold.
   * @returns The requested side of the final bracket,
   *   within `tolerance` of the boundary, or one double from it when the
   *   tolerance is finer than that; `high` itself when the bracket is already
   *   no wider than `tolerance`.
   * @throws If the tolerance is not positive.
   */
  export function bracketedBisection(
    holds: (x: number) => boolean,
    low: number,
    high: number,
    tolerance: number,
    end: "lower" | "upper" = "upper",
  ): number {
    if (tolerance <= 0)
      throw new Error("A bracketed bisection needs a positive tolerance");
    let lo: number = low;
    let hi: number = high;
    while (Math.abs(hi - lo) > tolerance) {
      // Ends past half the largest double overflow their sum; halving each
      // first keeps that midpoint finite.
      const mid: number =
        Math.abs(lo) > Number.MAX_VALUE / 2 ||
        Math.abs(hi) > Number.MAX_VALUE / 2
          ? lo / 2 + hi / 2
          : (lo + hi) / 2;

      // Adjacent ends have no double between them: the midpoint rounds onto
      // one, and keeping it would repeat the same bracket forever.
      if (mid <= Math.min(lo, hi) || mid >= Math.max(lo, hi)) break;
      if (holds(mid)) lo = mid;
      else hi = mid;
    }
    return end === "lower" ? lo : hi;
  }

  /**
   * Close a bracket onto the place where a continuous reading crosses from one
   * side of a threshold to the other, keeping which end lies on which side: the
   * lower end is never past the threshold and the upper end always is, as a
   * bisection keeps them, at a final width no greater than the one asked.
   *
   * The reading is first driven by the Illinois false position
   * (`bracketedRoot`), each of whose readings is inside the bracket and moves
   * the end of its own side exactly as a bisection's reading does. Whatever
   * width that leaves (a reading of exactly zero ends it at once; a reading
   * that is not finite is never handed to it) is then bisected away, so the
   * final width is the caller's whatever the reading does. A caller that asks
   * the width a number of bisections would leave therefore gets a crossing at
   * least as fine as theirs, in fewer readings where the reading is smooth.
   *
   * @param props The reading less its threshold (`f`, positive on one side);
   *   which sign is past the threshold (`past`); the bracket's two ends, `low`
   *   not past and `high` past; their readings when the caller has them
   *   (`known`), so they are not read again; and the final width, positive.
   * @returns The final bracket: `low`, the greatest argument read that is not
   *   past the threshold, and `high`, the least read that is.
   */
  export function bracketedCrossing(
    props: IBracketedCrossingProps,
  ): IBracketedCrossingResult {
    const first: number = props.known?.low ?? props.f(props.low);
    const last: number = props.known?.high ?? props.f(props.high);
    // The bracket after a reading `value` at `x` inside it.
    function narrowed(
      bracket: IBracketedCrossingResult,
      x: number,
      value: number,
    ): IBracketedCrossingResult {
      if (!(x > bracket.low && x < bracket.high)) return bracket;
      return props.past(value)
        ? { low: bracket.low, high: x }
        : { low: x, high: bracket.high };
    }
    const whole: IBracketedCrossingResult = {
      low: props.low,
      high: props.high,
    };
    let { low, high }: IBracketedCrossingResult =
      first !== 0 &&
      last !== 0 &&
      first > 0 !== last > 0 &&
      props.tolerance > 0
        ? foldRootSearch<IBracketedCrossingResult>(
            (
              x: number,
              bracket: IBracketedCrossingResult,
            ): readonly [number, IBracketedCrossingResult] => {
              if (x === props.low) return [first, bracket];
              if (x === props.high) return [last, bracket];
              const value: number = props.f(x);
              return [value, narrowed(bracket, x, value)];
            },
            whole,
            props.low,
            props.high,
            props.tolerance,
            64,
          ).carried
        : whole;
    while (high - low > props.tolerance) {
      const mid: number = (low + high) / 2;
      if (mid <= low || mid >= high) break;
      if (props.past(props.f(mid))) high = mid;
      else low = mid;
    }
    return { low, high };
  }

  /**
   * The argument at which a function of one variable is least on an interval,
   * by Brent's method (Brent 1973, "Algorithms for Minimization without
   * Derivatives", chapter 5, `localmin`).
   *
   * Each step fits a parabola through the three best points found and takes its
   * lowest point when that lies inside the bracket, moves less than half the
   * step before last and does not come within the tolerance of an end;
   * otherwise it takes a golden-section step into the larger part. The bracket
   * always holds the least point found, so on a function with one low on the
   * interval (a convex one, for instance) the search closes on it superlinearly
   * where the function is smooth and never slower than golden section where it
   * is not (a kink, a flat stretch).
   *
   * @param f The function; it is evaluated only inside the interval, never at
   *   its ends.
   * @param low One end of the interval.
   * @param high The other end.
   * @param tolerance The absolute width, in the argument's unit, the low is
   *   located to; positive.
   * @param limit The most evaluations.
   * @returns The argument of the least value found and that value.
   * @throws If the tolerance is not positive.
   */
  export function bracketedMinimum(
    f: (x: number) => number,
    low: number,
    high: number,
    tolerance: number,
    limit: number = 64,
  ): IBracketedMinimumResult {
    if (tolerance <= 0)
      throw new Error("A bracketed minimum needs a positive tolerance");
    let a: number = Math.min(low, high);
    let b: number = Math.max(low, high);
    let x: number = a + GOLDEN_SHARE * (b - a);
    let w: number = x;
    let v: number = x;
    let fx: number = f(x);
    let fw: number = fx;
    let fv: number = fx;
    let d: number = 0;
    let e: number = 0;
    for (let k: number = 1; k < limit; k++) {
      const middle: number = (a + b) / 2;
      const near: number = MINIMUM_ARGUMENT_TOLERANCE * Math.abs(x) + tolerance;
      if (Math.abs(x - middle) <= 2 * near - (b - a) / 2) break;
      let parabolic: boolean = false;
      if (Math.abs(e) > near) {
        // The parabola through (v, fv), (w, fw) and (x, fx).
        const r: number = (x - w) * (fx - fv);
        let q: number = (x - v) * (fx - fw);
        let p: number = (x - v) * q - (x - w) * r;
        q = 2 * (q - r);
        if (q > 0) p = -p;
        else q = -q;
        if (
          Math.abs(p) < Math.abs(0.5 * q * e) &&
          p > q * (a - x) &&
          p < q * (b - x)
        ) {
          e = d;
          d = p / q;
          const u: number = x + d;
          if (u - a < 2 * near || b - u < 2 * near)
            d = x < middle ? near : -near;
          parabolic = true;
        }
      }
      if (!parabolic) {
        e = x < middle ? b - x : a - x;
        d = GOLDEN_SHARE * e;
      }
      const u: number =
        Math.abs(d) >= near ? x + d : x + (d > 0 ? near : -near);
      const fu: number = f(u);
      if (fu <= fx) {
        if (u < x) b = x;
        else a = x;
        v = w;
        fv = fw;
        w = x;
        fw = fx;
        x = u;
        fx = fu;
      } else {
        if (u < x) a = u;
        else b = u;
        if (fu <= fw || w === x) {
          v = w;
          fv = fw;
          w = u;
          fw = fu;
        } else if (fu <= fv || v === x || v === w) {
          v = u;
          fv = fu;
        }
      }
    }
    return { at: x, value: fx };
  }

  /**
   * A root of a continuous function between two arguments where it takes
   * opposite signs, by the Illinois variant of the false position method
   * (Dowell and Jarratt 1971).
   *
   * Each step evaluates the function where the chord through the bracket's two
   * ends crosses zero and keeps the half that still brackets the root. When the
   * same end is kept twice in a row its value is halved for the next chord, so
   * both ends close on the root and the order of convergence is about 1.44 on a
   * smooth function, against one bit a step for bisection. The root never
   * leaves the bracket, so the method needs no derivative. A chord that
   * rounds to an endpoint gets one half-tolerance inward probe before
   * bisection. The search still requires a sign-changing bracket.
   *
   * @param f The function.
   * @param low One end of the bracket.
   * @param high The other end.
   * @param tolerance The bracket width at which the search stops, in the
   *   argument's unit; positive.
   * @param limit The most evaluations after the two ends'.
   * @returns The last argument evaluated within `tolerance` of a root, or
   *   the endpoint itself when the function is zero there.
   * @throws If the ends share a sign, the tolerance is not positive, or the
   *   search cannot contract the bracket to the requested width.
   */
  export function bracketedRoot(
    f: (x: number) => number,
    low: number,
    high: number,
    tolerance: number,
    limit: number = 64,
  ): number {
    const found: IAutoMovieRootSearch = AutoMovieEngineMath.bracketedRootSearch(
      f,
      low,
      high,
      tolerance,
      limit,
    );
    if (!found.success)
      throw new Error(
        found.type === "limit"
          ? "A bracketed root did not reach its requested width"
          : "A bracketed root lost its reading",
      );
    return found.value;
  }

  /**
   * The same root search as {@link bracketedRoot} for a function that may have
   * no reading at an argument. Valid readings take identical steps; the search
   * stops at the first argument whose reading is null.
   *
   * @param f The function, null where it has no reading.
   * @param low One end of the bracket.
   * @param high The other end.
   * @param tolerance The bracket width at which the search stops, in the
   *   argument's unit; positive.
   * @param limit The most evaluations after the two ends'.
   * @returns The root as {@link bracketedRoot} returns it, or an `evaluation`
   *   refusal naming the unread argument, or a `limit` refusal with the
   *   last evaluated argument and the remaining bracket.
   * @throws If the two read ends share a sign or the tolerance is not positive.
   */
  export function bracketedRootSearch(
    f: (x: number) => number | null,
    low: number,
    high: number,
    tolerance: number,
    limit: number = 64,
  ):
    | IAutoMovieRootSearchSuccess
    | IAutoMovieRootSearchEvaluation
    | IAutoMovieRootSearchLimit {
    return foldRootSearch<null>(
      (x: number): readonly [number | null, null] => [f(x), null],
      null,
      low,
      high,
      tolerance,
      limit,
    ).search;
  }

  /**
   * Clamp a scalar into the closed unit interval [0, 1].
   *
   * Values below zero become zero and values above one become one; NaN stays
   * NaN, so a malformed input is never disguised as an endpoint. Segment
   * parameters and blend fractions share this one owner.
   */
  export function clampUnitInterval(value: number): number {
    return Math.min(1, Math.max(0, value));
  }

  /**
   * Prepare the closest horizontal point on the closed start/end segment, with
   * returned Y zero. Exact coincident endpoints remain a point; every nonzero
   * span remains a segment. Coordinates share one metre frame. The shared
   * segment query's finite arithmetic admission and binary64 witness precision
   * apply after height is discarded.
   */
  export function prepareClosestPointOnSegmentXZ(
    start: Pick<IAutoMovieVector3, "x" | "z">,
    end: Pick<IAutoMovieVector3, "x" | "z">,
  ): (point: Pick<IAutoMovieVector3, "x" | "z">) => IAutoMovieVector3 {
    const flatStart: IAutoMovieVector3 = { x: start.x, y: 0, z: start.z };
    const flatEnd: IAutoMovieVector3 = { x: end.x, y: 0, z: end.z };
    const flat = solveClosestSegmentParameters.prepareClosestSegment(
      flatStart,
      flatEnd,
    );
    return (point: Pick<IAutoMovieVector3, "x" | "z">): IAutoMovieVector3 => {
      const query: IAutoMovieVector3 = { x: point.x, y: 0, z: point.z };
      return solveClosestSegmentParameters.closestPreparedSegmentPoints(
        solveClosestSegmentParameters.prepareClosestSegment(query, query),
        flat,
      ).pointB;
    };
  }

  /**
   * Closest witnesses on bounded segments in one metre coordinate frame. Inputs
   * are unchanged; each result owns its points. segmentSegmentDistance consumes
   * this same calculation, including its precision and failure contract.
   *
   * Minimise |r+s_u-t_v| over [0,1]^2. The four boundary minima and the minimum
   * on the clipped stationary line u.(r+s_u-t_v)=0 contain a global minimiser.
   * On that line the residual is affine: project its origin onto that residual
   * segment without dividing by |u|^2*|v|^2-(u.v)^2. This avoids cancellation
   * and the absolute parallel threshold that lost small interior closest pairs.
   * The constrained-quadratic construction follows Eberly, Robust Computation
   * of Distance Between Line Segments (2023), sections 2 and 4; here the
   * clipped stationary line is minimised by its residual segment directly.
   *
   * Local differences are scaled by their largest component before dot
   * products. Math.hypot retains tiny residual lengths without squaring them to
   * zero. Exact zero-length segments remain points. Overflowed differences, a
   * nonzero span whose scaled squared length underflows, or an unrepresentable
   * witness distance refuse rather than fabricate separation. Binary64
   * witnesses still round: this is not an exact contact predicate or a
   * certified distance lower bound. Callers own their precision allowance and
   * represented-output verification. Equal computed residual distances choose
   * the lowest first-segment parameter, then the lowest second parameter.
   * Reversing a segment changes that canonical orientation on a nonunique
   * minimum; it does not change the separation.
   *
   * @see https://www.geometrictools.com/Documentation/DistanceLine3Line3.pdf (modified September 21, 2023), sections 2 and 4.
   */
  export function closestPointsBetweenSegments(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
    d: IAutoMovieVector3,
  ): IAutoMovieClosestSegmentPoints {
    return solveClosestSegmentParameters.closestPreparedSegmentPoints(
      solveClosestSegmentParameters.prepareClosestSegment(a, b),
      solveClosestSegmentParameters.prepareClosestSegment(c, d),
    );
  }

  /**
   * Evaluate one finite orientation-preserving 3횞3 deformation Jacobian. Input
   * and returned matrix use row-major order and dimensionless entries. The
   * cofactor matrix is det(J) times inverse(J)-transpose, so it transports
   * oriented area vectors and positive determinant leaves normal direction
   * unchanged by that scalar. No inverse or absolute singularity epsilon is
   * used.
   *
   * This is the arithmetic owner used by createMeshDeformer's normal and
   * face-direction checks. It does not construct a deformation Jacobian, choose
   * a surface's transverse extension, or establish emitted geometry. The
   * consumer still checks every used transported vector and actual cell:
   * cofactor entries can overflow even when the determinant remains finite.
   * Caller arrays are unchanged and the returned object/matrix are owned.
   */
  export function cofactorJacobian(
    jacobian: readonly number[],
  ): IAutoMovieJacobianCofactor {
    if (jacobian.length !== 9)
      throw new Error("Mesh Jacobian needs nine row-major entries.");
    const a: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      jacobian[0],
      jacobian[3],
      jacobian[6],
    );
    const b: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      jacobian[1],
      jacobian[4],
      jacobian[7],
    );
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      jacobian[2],
      jacobian[5],
      jacobian[8],
    );
    const bc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(b, c);
    const ca: IAutoMovieVector3 = AutoMovieEngineVector3.cross(c, a);
    const ab: IAutoMovieVector3 = AutoMovieEngineVector3.cross(a, b);
    const determinant: number = admitJacobianTerm(
      admitJacobianTerm(
        admitJacobianTerm(a.x * bc.x) + admitJacobianTerm(a.y * bc.y),
      ) + admitJacobianTerm(a.z * bc.z),
    );
    if (determinant <= 0)
      throw new Error(
        "Mesh deformation must not overflow and must preserve local surface orientation.",
      );
    return {
      determinant,
      matrix: [bc.x, ca.x, ab.x, bc.y, ca.y, ab.y, bc.z, ca.z, ab.z],
    };
  }

  /**
   * 2D convex hull and point queries over the horizontal XZ plane.
   *
   * Points are {@link IAutoMovieVector3}; only `x` and `z` are used (`y`
   * ignored), because support and balance are decided by the ground-plane
   * footprint. The hull is built with Andrew's monotone chain, deterministic
   * (no `Math.random`) so support/topple judgments are reproducible, and
   * canonicalized to counter-clockwise order, so callers never have to assume
   * the input points were given convex or correctly ordered.
   */
  export function prepareConvexHull2D(): (
    points: readonly IAutoMovieVector3[],
  ) => IAutoMovieVector3[] {
    const hullVerticesXZ: (
      points: readonly IAutoMovieVector3[],
    ) => IAutoMovieVector3[] = AutoMovieEnginePlanarHull.prepareVertices(
      "x",
      "z",
    );
    return (points: readonly IAutoMovieVector3[]): IAutoMovieVector3[] => {
      const unique: IAutoMovieVector3[] = dedupeXZ(points);
      if (unique.length <= 2) return unique;

      const hull: IAutoMovieVector3[] = hullVerticesXZ(unique);

      // All input points collinear ??the chain collapses to the two extremes.
      return hull.length >= 3 ? hull : dedupeXZ(hull);
    };
  }

  /**
   * Expand admitted interval CSC into the engine's zero/nonnegative standard
   * form. Equalities precede finite upper/lower sides; a lower side negates A
   * and b. Original-row signed dual reconstruction uses the returned mapping.
   * Caller arrays are copied before subsequent numerical scaling; initial is
   * ignored.
   */
  export function createQuadraticConicProgram(
    input: ISparseQuadraticProgram,
  ): IAutoMovieQuadraticConicProgram {
    const n: number = input.diagonal.length;
    const count: number = input.lower.length;
    const mapping: ICreateQuadraticConicProgramMappingItem[] = [];
    const sides: number[][] = Array.from({ length: count }, (): number[] => []);
    for (let row: number = 0; row < count; row++)
      if (input.lower[row] === input.upper[row])
        mapping.push({ original: row, sign: 1, bound: input.lower[row]! });
    const equalities: number = mapping.length;
    for (let row: number = 0; row < count; row++) {
      if (input.lower[row] === input.upper[row]) continue;
      if (input.upper[row]! < AutoMovieEngineQuadraticInfinity)
        mapping.push({ original: row, sign: 1, bound: input.upper[row]! });
      if (input.lower[row]! > -AutoMovieEngineQuadraticInfinity)
        mapping.push({ original: row, sign: -1, bound: -input.lower[row]! });
    }
    for (let row: number = 0; row < mapping.length; row++)
      sides[mapping[row]!.original]!.push(row);
    const columns: Int32Array = new Int32Array(n + 1);
    const rows: number[] = [];
    const values: number[] = [];
    for (let column: number = 0; column < n; column++) {
      const entries: ICreateQuadraticConicProgramEntry[] = [];
      for (
        let at: number = input.columns[column]!;
        at < input.columns[column + 1]!;
        at++
      )
        for (const row of sides[input.rowIndices[at]!]!)
          entries.push({ row, value: mapping[row]!.sign * input.values[at]! });
      entries.sort(
        (a: { row: number }, b: { row: number }): number => a.row - b.row,
      );
      for (const entry of entries) {
        rows.push(entry.row);
        values.push(entry.value);
      }
      if (rows.length > 0x7fffffff)
        throw new Error("Expanded quadratic matrix exceeds int32 storage.");
      columns[column + 1] = rows.length;
    }
    const b: Float64Array = Float64Array.from(
      mapping,
      (entry: { bound: number }): number => entry.bound,
    );
    return {
      n,
      m: mapping.length,
      equalities,
      p: Float64Array.from(input.diagonal),
      q: Float64Array.from(input.linear),
      b,
      columns,
      rows: Int32Array.from(rows),
      values: Float64Array.from(values),
      originalRows: Int32Array.from(
        mapping,
        (entry: { original: number }): number => entry.original,
      ),
      signs: Float64Array.from(
        mapping,
        (entry: { sign: number }): number => entry.sign,
      ),
      d: new Float64Array(n).fill(1),
      e: new Float64Array(mapping.length).fill(1),
      c: 1,
      normq: input.linear.reduce(
        (norm: number, value: number): number =>
          Math.max(norm, Math.abs(value)),
        0,
      ),
      normb: b.reduce(
        (norm: number, value: number): number =>
          Math.max(norm, Math.abs(value)),
        0,
      ),
    };
  }

  /**
   * Factor a working transpose by column-pivoted Householder QR, without A_A'.
   * Only structural identities reduce rows: a nonzero free a_x_j=0 fixes x_j=0,
   * irrespective of a's magnitude/sign, and an all-zero zero endpoint is
   * tautological. Every other numerical rank ambiguity refuses rather than
   * discarding a row. Original coefficients/bounds are borrowed read-only; all
   * factors are owned. Gill and Wong (2014), sections 2-3, require an
   * independent working basis: https://www.ccom.ucsd.edu/~peg/papers/genqp.pdf
   * Binary64 rank readings and affine reconstruction remain separate from the
   * refinement caller's unchanged full original-row KKT and geometry
   * admission.
   */
  export function createQuadraticConstraintBasis(
    rows: readonly IAutoMovieQuadraticRow[],
    bounds: readonly number[],
    free: readonly boolean[],
    variables: number,
  ): IAutoMovieQuadraticConstraintBasis {
    const result: IAutoMovieQuadraticConstraintBasis = {
      variables,
      rank: 0,
      refusal: null,
      rankThreshold: 0,
      order: [],
      divisors: [],
      triangular: [],
      range: [],
      nullspace: [],
      particular: [],
      equivalentFreeRows: [],
    };
    function fail(reason: string): IAutoMovieQuadraticConstraintBasis {
      return { ...result, refusal: reason };
    }
    if (bounds.length !== rows.length || free.length !== rows.length)
      return fail("working-basis-endpoints-incomplete");
    if (variables < 0) return fail("working-basis-dimension-not-representable");
    try {
      result.particular = new Array<number>(variables).fill(0);
      const columns: number[][] = [],
        ordinals: number[] = [],
        divisors: number[] = [];
      const endpoints: number[] = [],
        singleton: (number | undefined)[] = [];
      for (let at: number = 0; at < rows.length; at++) {
        const row: IAutoMovieQuadraticRow = rows[at];
        // The corners whose weight is not zero.
        const nonzero: number[] = [...row.indices.keys()].filter(
          (corner: number): boolean => row.weights[corner] !== 0,
        );
        if (nonzero.length === 0) {
          if (bounds[at] !== 0)
            return fail("working-zero-normal-has-nonzero-endpoint");
          continue;
        }
        const exactSingleton: boolean =
          free[at] && bounds[at] === 0 && nonzero.length === 1;
        const existing: number | undefined = exactSingleton
          ? singleton[row.indices[nonzero[0]]]
          : undefined;
        if (existing !== undefined) {
          result.equivalentFreeRows[existing].push(at);
          continue;
        }
        const column: number[] = new Array<number>(variables).fill(0);
        let divisor: number = 0;
        if (exactSingleton) {
          // The first corner of the one column a weight is in, its weight zero
          // or not.
          let first: number = nonzero[0];
          for (let corner: number = first - 1; corner >= 0; corner--)
            if (row.indices[corner] === row.indices[nonzero[0]]) first = corner;
          divisor = row.weights[first];
          column[row.indices[nonzero[0]]] = 1;
          singleton[row.indices[nonzero[0]]] = result.equivalentFreeRows.length;
          result.equivalentFreeRows.push([at]);
        } else {
          for (const value of row.weights) divisor = Math.hypot(divisor, value);
          for (let corner: number = 0; corner < row.indices.length; corner++)
            column[row.indices[corner]] = row.weights[corner] / divisor;
          if (
            row.weights.some(
              (value: number, corner: number): boolean =>
                value !== 0 && column[row.indices[corner]] === 0,
            )
          )
            return fail(
              "working-normal-normalization-lost-a-nonzero-coefficient",
            );
        }
        const endpoint: number = bounds[at] / divisor;
        if (bounds[at] !== 0 && endpoint === 0)
          return fail("working-normal-normalization-not-representable");
        columns.push(column);
        ordinals.push(at);
        divisors.push(divisor);
        endpoints.push(endpoint);
      }
      const count: number = columns.length;
      if (count > variables)
        return fail("working-basis-has-unresolved-dependent-rows");
      function norm(values: readonly number[], start: number): number {
        let value: number = 0;
        for (let at: number = start; at < values.length; at++)
          value = Math.hypot(value, values[at]);
        return value;
      }
      let originalMaximum: number = 0;
      for (const column of columns)
        originalMaximum = Math.max(originalMaximum, norm(column, 0));
      result.rankThreshold =
        Math.max(variables, count) * Number.EPSILON * originalMaximum;
      const reflectors: number[][] = [];
      for (let at: number = 0; at < count; at++) {
        let selected: number = at,
          magnitude: number = 0;
        for (let column: number = at; column < count; column++) {
          const value: number = norm(columns[column], at);
          if (value > magnitude) {
            selected = column;
            magnitude = value;
          }
        }
        if (magnitude <= result.rankThreshold)
          return fail("working-basis-numerical-rank-unresolved");
        [columns[at], columns[selected]] = [columns[selected], columns[at]];
        [ordinals[at], ordinals[selected]] = [ordinals[selected], ordinals[at]];
        [divisors[at], divisors[selected]] = [divisors[selected], divisors[at]];
        [endpoints[at], endpoints[selected]] = [
          endpoints[selected],
          endpoints[at],
        ];
        const reflector: number[] = columns[at].slice(at);
        reflector[0] += reflector[0] >= 0 ? magnitude : -magnitude;
        const length: number = norm(reflector, 0);
        for (let row: number = 0; row < reflector.length; row++)
          reflector[row] /= length;
        for (let column: number = at; column < count; column++) {
          let dot: number = 0;
          for (let row: number = 0; row < reflector.length; row++)
            dot += reflector[row] * columns[column][at + row];
          for (let row: number = 0; row < reflector.length; row++)
            columns[column][at + row] -= 2 * dot * reflector[row];
        }
        reflectors.push(reflector);
        result.rank++;
      }
      function apply(values: number[]): number[] {
        for (let at: number = count - 1; at >= 0; at--) {
          const reflector: number[] = reflectors[at];
          let dot: number = 0;
          for (let row: number = 0; row < reflector.length; row++)
            dot += reflector[row] * values[at + row];
          for (let row: number = 0; row < reflector.length; row++)
            values[at + row] -= 2 * dot * reflector[row];
        }
        return values;
      }
      result.order = ordinals;
      result.divisors = divisors;
      result.triangular = Array.from(
        { length: count },
        (_: unknown, row: number): number[] =>
          Array.from({ length: count }, (_: unknown, column: number): number =>
            column < row ? 0 : columns[column][row],
          ),
      );
      const coordinates: number[] = new Array<number>(variables).fill(0);
      for (let row: number = 0; row < count; row++) {
        let value: number = endpoints[row];
        for (let column: number = 0; column < row; column++)
          value -= result.triangular[column][row] * coordinates[column];
        coordinates[row] = value / result.triangular[row][row];
      }
      result.particular = apply(coordinates);
      for (let column: number = 0; column < variables; column++) {
        const vector: number[] = new Array<number>(variables).fill(0);
        vector[column] = 1;
        (column < count ? result.range : result.nullspace).push(apply(vector));
      }

      return result;
    } catch (error: unknown) {
      return fail(
        "working-basis-representation-refused: " +
          (error instanceof Error ? error.message : String(error)),
      );
    }
  }

  /**
   * Own sparse LDL-transpose factors of [diag(P), A'; A, -diag(H)]. H is zero
   * for equality rows and s/z for inequalities. Symbolic elimination and
   * ordering are reused within this solve; only diagonal values change between
   * iterations. Davis's left-looking elimination-tree LDL algorithm computes
   * actual fill. Signed static/dynamic pivot stabilization affects factors
   * only; every solve refines against the original, unregularized KKT matrix.
   * Twofold product sums retain cancellation in elimination, substitution and
   * original-system residuals; rounded residuals cannot certify their own
   * error.
   *
   * The regularization/refinement constants retain Clarabel 0.11.1 defaults.
   *
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/qdldl/qdldl.rs}
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/kktsolvers/direct/quasidef/directldlkktsolver.rs}
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/settings.rs} Finite
   * refinement is not a convergence proof: the interior-point owner must
   * still establish the original primal/dual residual and objective-gap tests.
   */
  export function createQuadraticFactor(
    data: QuadraticData,
  ): IAutoMovieCreateQuadraticFactor.IResult {
    return prepareQuadraticFactor(data)(data);
  }

  /**
   * Bind numeric data to one ordered KKT sparsity pattern.
   *
   * Keep the constraint column starts, row slots and Hessian edge slots in
   * their prepared order. Values in those slots can change, including to or
   * from zero.
   *
   * @throws {RangeError} The binding changes the prepared dimensions or slots.
   */
  export function prepareQuadraticFactor(
    data: QuadraticData,
  ): (numeric: QuadraticData) => IAutoMovieCreateQuadraticFactor.IResult {
    const { n, m } = data;
    const columns: Int32Array = data.columns.slice();
    const rows: Int32Array = data.rows.slice();
    const edges: Pick<QuadraticEdge, "row" | "column">[] = (
      data.edges ?? []
    ).map(({ row, column }) => ({ row, column }));
    const size: number = n + m;
    const order: Int32Array = AutoMovieEngineMath.orderQuadraticMatrix(data);
    const inverse: Int32Array = new Int32Array(size);
    for (let at: number = 0; at < size; at++) inverse[order[at]!] = at;
    const entries: ICreateQuadraticFactorEntryItem[][] = Array.from(
      { length: size },
      (): { row: number; value: number }[] => [],
    );
    for (let column: number = 0; column < n; column++)
      for (
        let at: number = columns[column]!;
        at < columns[column + 1]!;
        at++
      ) {
        const a: number = inverse[column]!;
        const b: number = inverse[n + rows[at]!]!;
        entries[Math.max(a, b)]!.push({
          row: Math.min(a, b),
          value: at,
        });
      }
    for (const [at, edge] of edges.entries()) {
      const a = inverse[edge.column]!;
      const b = inverse[edge.row]!;
      entries[Math.max(a, b)]!.push({ row: Math.min(a, b), value: ~at });
    }
    const ap: Int32Array = new Int32Array(size + 1);
    const ai: Int32Array = new Int32Array(size + rows.length + edges.length);
    const sources = new Int32Array(ai.length);
    const diagonal: Int32Array = new Int32Array(size);
    let cursor: number = 0;
    for (let column: number = 0; column < size; column++) {
      entries[column]!.sort(
        (a: { row: number }, b: { row: number }): number => a.row - b.row,
      );
      for (const entry of entries[column]!) {
        ai[cursor] = entry.row;
        sources[cursor++] = entry.value;
      }
      diagonal[column] = cursor;
      ai[cursor++] = column;
      ap[column + 1] = cursor;
      entries[column]!.length = 0;
    }

    const coneDiagonal: Int32Array = new Int32Array(m);
    for (let row: number = 0; row < m; row++)
      coneDiagonal[row] = diagonal[inverse[n + row]!]!;

    // Symbolic elimination determines exact storage before numeric iterations.
    const parent: Int32Array = new Int32Array(size).fill(-1);
    const marks: Int32Array = new Int32Array(size).fill(-1);
    const symbolic: Int32Array = new Int32Array(size);
    for (let column: number = 0; column < size; column++) {
      marks[column] = column;
      for (let at: number = ap[column]!; at < ap[column + 1]!; at++) {
        let row: number = ai[at]!;
        while (marks[row] !== column) {
          if (parent[row] === -1) parent[row] = column;
          symbolic[row]++;
          marks[row] = column;
          row = parent[row]!;
        }
      }
    }
    const lp: Int32Array = new Int32Array(size + 1);
    let fill: number = 0;
    for (let column: number = 0; column < size; column++) {
      fill += symbolic[column]!;
      if (fill > 0x7fffffff)
        throw new Error("Quadratic sparse factor exceeds int32 storage.");
      lp[column + 1] = fill;
    }

    // Bind the QDLDL elimination order and its lower CSC slots once. The
    // topology depends on A and P, while a cone update changes only values.
    const updateStarts: Int32Array = new Int32Array(size + 1);
    const updateRows: Int32Array = new Int32Array(fill);
    const updateSlots: Int32Array = new Int32Array(fill);
    const li: Int32Array = new Int32Array(fill);
    const next: Int32Array = lp.slice(0, size);
    const pattern: Int32Array = new Int32Array(size);
    const path: Int32Array = new Int32Array(size);
    marks.fill(-1);
    let scheduled: number = 0;
    for (let column: number = 0; column < size; column++) {
      let top: number = size;
      marks[column] = column;
      for (let at: number = ap[column]!; at < diagonal[column]!; at++) {
        let row: number = ai[at]!;
        let length: number = 0;
        while (marks[row] !== column) {
          path[length++] = row;
          marks[row] = column;
          row = parent[row]!;
        }
        while (length !== 0) pattern[--top] = path[--length]!;
      }
      for (; top < size; top++) {
        const row: number = pattern[top]!;
        const slot: number = next[row]!;
        next[row] = slot + 1;
        li[slot] = column;
        updateRows[scheduled] = row;
        updateSlots[scheduled++] = slot;
      }
      updateStarts[column + 1] = scheduled;
    }

    // Factor solves are synchronous and return owned vectors.
    let solveWorkspace: IQuadraticSolveWorkspace | undefined;

    /*
     * Solve stabilized factors in permuted coordinates.
     */
    function substitute(
      { lx, pivots }: INumericFactor,
      rhs: Float64Array,
      target: Float64Array,
      sums: Float64Array,
    ): void {
      for (let at: number = 0; at < size; at++) {
        sums[2 * at] = rhs[at]!;
        sums[2 * at + 1] = 0;
      }
      for (let column: number = 0; column < size; column++) {
        const value: number = sums[2 * column]! + sums[2 * column + 1]!;
        target[column] = value;
        const end: number = lp[column + 1]!;
        for (let at: number = lp[column]!; at < end; at++)
          addQuadraticProduct(sums, li[at]!, -lx[at]!, value);
      }
      for (let column: number = size - 1; column >= 0; column--) {
        sums[2 * column] = target[column]! / pivots[column]!;
        sums[2 * column + 1] = 0;
        const end: number = lp[column + 1]!;
        for (let at: number = lp[column]!; at < end; at++)
          addQuadraticProduct(sums, column, -lx[at]!, target[li[at]!]!);
        target[column] = sums[2 * column]! + sums[2 * column + 1]!;
      }
    }

    /*
     * Residual uses the matrix's true diagonal, never its factor stabilization.
     */
    function residual(
      { av }: INumericFactor,
      rhs: Float64Array,
      x: Float64Array,
      error: Float64Array,
      sums: Float64Array,
    ): number {
      for (let at: number = 0; at < size; at++) {
        sums[2 * at] = rhs[at]!;
        sums[2 * at + 1] = 0;
      }
      for (let column: number = 0; column < size; column++)
        for (let at: number = ap[column]!; at < ap[column + 1]!; at++) {
          const row: number = ai[at]!;
          AutoMovieEngineMath.addQuadraticProduct(
            sums,
            row,
            -av[at]!,
            x[column]!,
          );
          if (row !== column)
            AutoMovieEngineMath.addQuadraticProduct(
              sums,
              column,
              -av[at]!,
              x[row]!,
            );
        }
      let norm: number = 0;
      for (let at: number = 0; at < size; at++) {
        error[at] = sums[2 * at]! + sums[2 * at + 1]!;
        norm = Math.max(norm, Math.abs(error[at]!));
      }
      return norm;
    }
    return (numeric: QuadraticData): IAutoMovieCreateQuadraticFactor.IResult => {
      const numericEdges: readonly QuadraticEdge[] = numeric.edges ?? [];
      if (
        numeric.n !== n ||
        numeric.m !== m ||
        numeric.p.length !== n ||
        numeric.values.length !== rows.length ||
        numeric.columns.length !== columns.length ||
        numeric.rows.length !== rows.length ||
        numericEdges.length !== edges.length ||
        !columns.every((start, i) => start === numeric.columns[i]) ||
        !rows.every((row, i) => row === numeric.rows[i]) ||
        !edges.every(
          ({ row, column }, i) =>
            row === numericEdges[i]!.row && column === numericEdges[i]!.column,
        )
      )
        throw new RangeError(
          "Quadratic data differs from its prepared factor pattern.",
        );
      const authored = Float64Array.from(sources, (at) =>
        at < 0 ? numericEdges[~at]!.value : (numeric.values[at] ?? 0),
      );
      function createNumericFactor(): INumericFactor {
        const av: Float64Array = authored.slice();
        let maxPrimalDiagonal: number = 0;
        for (let column: number = 0; column < n; column++) {
          const value: number = numeric.p[column]!;
          av[diagonal[inverse[column]!]!] = value;
          maxPrimalDiagonal = Math.max(maxPrimalDiagonal, Math.abs(value));
        }
        return {
          av,
          lx: new Float64Array(fill),
          pivots: new Float64Array(size),
          maxPrimalDiagonal,
        };
      }

      /* Refactor the changed diagonal in existing numeric storage. */
      function refactor(
        { av, lx, pivots, maxPrimalDiagonal }: INumericFactor,
        h: Float64Array,
        y: Float64Array,
        pivotSum: Float64Array,
      ): boolean {
        let maxDiagonal: number = maxPrimalDiagonal;
        for (let row: number = 0; row < m; row++) {
          const value: number = -h[row]!;
          av[coneDiagonal[row]!] = value;
          maxDiagonal = Math.max(maxDiagonal, Math.abs(value));
        }
        const shift: number =
          1e-8 + Number.EPSILON * Number.EPSILON * maxDiagonal;
        for (let column: number = 0; column < size; column++) {
          const sign: number = order[column]! < n ? 1 : -1;
          pivotSum[0] = av[diagonal[column]!]!;
          pivotSum[1] = 0;
          AutoMovieEngineMath.addQuadraticProduct(pivotSum, 0, sign, shift);
          for (let at: number = ap[column]!; at < diagonal[column]!; at++)
            AutoMovieEngineMath.addQuadraticProduct(y, ai[at]!, av[at]!, 1);
          for (
            let entry: number = updateStarts[column]!;
            entry < updateStarts[column + 1]!;
            entry++
          ) {
            const row: number = updateRows[entry]!;
            const value: number = y[2 * row]! + y[2 * row + 1]!;
            y[2 * row] = 0;
            y[2 * row + 1] = 0;
            const end: number = updateSlots[entry]!;
            for (let at: number = lp[row]!; at < end; at++)
              AutoMovieEngineMath.addQuadraticProduct(
                y,
                li[at]!,
                -lx[at]!,
                value,
              );
            const factor: number = value / pivots[row]!;
            AutoMovieEngineMath.addQuadraticProduct(
              pivotSum,
              0,
              -value,
              factor,
            );
            lx[end] = factor;
          }
          let pivot: number = pivotSum[0]! + pivotSum[1]!;
          if (pivot * sign < 1e-13) pivot = sign * 2e-7;
          // Accumulated products of finite entries can overflow the pivot.
          if (pivot === 0 || AutoMovieEngineMath.overflowsBinary64(pivot))
            return false;
          pivots[column] = pivot;
        }
        return true;
      }

      /* Solve and refine against the unregularized matrix. */
      function solveFactor(
        factor: INumericFactor,
        rhs: Float64Array,
        destination?: Float64Array,
      ): Float64Array | undefined {
        if (rhs.length !== size) return undefined;
        solveWorkspace ??= {
          permuted: new Float64Array(size),
          error: new Float64Array(size),
          sums: new Float64Array(2 * size),
          first: new Float64Array(size),
          second: new Float64Array(size),
        };
        const { permuted, error, sums, first, second } = solveWorkspace;
        let normb: number = 0;
        for (let at: number = 0; at < size; at++) {
          permuted[at] = rhs[order[at]!]!;
          normb = Math.max(normb, Math.abs(permuted[at]!));
        }
        let solution: Float64Array = first;
        let trial: Float64Array = second;
        substitute(factor, permuted, solution, sums);
        // Substitution through finite factors can overflow binary64.
        if (solution.some(AutoMovieEngineMath.overflowsBinary64))
          return undefined;
        let norm: number = residual(
          factor,
          permuted,
          solution,
          error,
          sums,
        );
        if (AutoMovieEngineMath.overflowsBinary64(norm)) return undefined;
        for (
          let pass: number = 0;
          pass < 10 && norm > 1e-12 + 1e-13 * normb;
          pass++
        ) {
          substitute(factor, error, trial, sums);
          for (let at: number = 0; at < size; at++)
            trial[at] = solution[at]! + trial[at]!;
          if (trial.some(AutoMovieEngineMath.overflowsBinary64))
            return undefined;
          const next: number = residual(
            factor,
            permuted,
            trial,
            error,
            sums,
          );
          if (AutoMovieEngineMath.overflowsBinary64(next)) return undefined;
          if (next < norm) {
            const previous: Float64Array = solution;
            solution = trial;
            trial = previous;
          }
          const ratio: number = norm / next;
          norm = next;
          if (ratio < 5) break;
        }
        const result: Float64Array = destination ?? new Float64Array(size);
        for (let at: number = 0; at < size; at++) {
          result[order[at]!] = solution[at]!;
        }
        return result;
      }

      return new QuadraticFactor(
        fill,
        (h: Float64Array): QuadraticFactorSolve | null => {
          const factor: INumericFactor = createNumericFactor();
          return refactor(
            factor,
            h,
            new Float64Array(2 * size),
            new Float64Array(2),
          )
            ? (rhs: Float64Array): Float64Array | undefined =>
                solveFactor(factor, rhs)
            : null;
        },
        (): IQuadraticIterationFactor => {
          // Clarabel.rs b6aa042, src/qdldl/qdldl.rs: refactor the same
          // numeric storage and solve into the caller's destination.
          // The constant direction stays live through both Newton steps.
          const factor: INumericFactor = createNumericFactor();
          const y: Float64Array = new Float64Array(2 * size);
          const pivotSum: Float64Array = new Float64Array(2);
          const constant: Float64Array = new Float64Array(size);
          const direction: Float64Array = new Float64Array(size);
          return {
            refactor: (h: Float64Array): boolean => {
              y.fill(0);
              return refactor(factor, h, y, pivotSum);
            },
            solveConstant: (rhs: Float64Array): Float64Array | undefined =>
              solveFactor(factor, rhs, constant),
            solve: (rhs: Float64Array): Float64Array | undefined =>
              solveFactor(factor, rhs, direction),
          };
        },
      );
    };
  }

  /**
   * Create the workspace of one quadratic solve. Byte requests are positive
   * integers at most 2^32-1, rounded up for aligned float64 storage. Each call
   * gives fresh zero-initialized storage at byte address zero, so no factor,
   * iterate or previous value survives into the next solve.
   */
  export function createQuadraticMemory(
    bytes: number,
  ): IAutoMovieCreateQuadraticMemory.IResult {
    if (bytes <= 0 || bytes > 0xffffffff)
      throw new Error(
        "Quadratic workspace needs a positive bounded integer byte count.",
      );
    const buffer: ArrayBuffer = new ArrayBuffer(8 * Math.ceil(bytes / 8));
    return {
      heap: {
        floats: new Float64Array(buffer),
        integers: new Int32Array(buffer),
      },
      address: 0,
    };
  }

  /**
   * Choose an exact key for pairs of welded vertex identities.
   *
   * A mesh consumer supplies the welded population once, then calls this key
   * function with integer endpoints in [0, vertexCount), retaining their order.
   * When vertexCount squared is a safe integer, from * vertexCount + to is an
   * injective base-vertexCount encoding and every intermediate is exact. Larger
   * populations retain a delimited integer pair instead of losing low bits or
   * introducing a mesh-size refusal. The representation stays fixed throughout
   * one traversal, so numeric and string identities cannot mix for one edge.
   * Directed consumers pass from/to unchanged; undirected consumers order the
   * pair before calling, since endpoint order is part of this key's identity.
   *
   * This helper owns pair encoding only. Position quantization, endpoint
   * ordering and incidence counts stay with the welding and consuming owners.
   * No geometry or caller state is mutated, and a malformed population refuses
   * before a key function exists. Endpoint admission is the consuming caller's
   * precondition.
   */
  export function createMeshEdgeKey(
    vertexCount: number,
  ): (from: number, to: number) => number | string {
    if (vertexCount < 0 || vertexCount > Number.MAX_SAFE_INTEGER)
      throw new Error("A mesh edge key needs a nonnegative safe vertex count.");
    return vertexCount * vertexCount <= Number.MAX_SAFE_INTEGER
      ? (from: number, to: number): number => from * vertexCount + to
      : (from: number, to: number): string => `${from}/${to}`;
  }

  /**
   * Capture mesh connectivity, physical source meaning and the legacy partition
   * before reusing an earlier topology admission. Source aliases still need
   * current-grid agreement; legacy vertices are rewelded on every candidate.
   * Coordinate-collapsed face ordinals are also captured: a formerly redundant
   * triangle becoming active changes incidence even with fixed source
   * identities. A source ID/domain mutation invalidates reuse even if incidence
   * is unchanged. Absolute positions and source-table numbering may change
   * without changing these facts. Capture owns its arrays, so later caller
   * mutations cannot rewrite its expectation. This matcher does not admit the
   * initial topology or certify any geometry, area, material, normal or
   * intersection.
   *
   * Invalid capture throws; malformed candidates return false for ordinary
   * validation rather than reusing a cached verdict. XYZ units are metres.
   */
  export function createMeshPhysicalPartitionMatcher(
    mesh: IAutoMovieMesh,
  ): (candidate: IAutoMovieMesh) => boolean {
    function capture(
      input: IAutoMovieMesh,
    ): ICreateMeshPhysicalPartitionMatcherCaptureResult {
      if (input.positions.length % 3 !== 0)
        throw new Error(
          "A mesh physical partition needs positions in whole xyz triples.",
        );
      const indices: number[] = AutoMovieEngineGeometry.triangleIndicesOf(
        input,
        "mesh physical partition",
      ).slice();
      const resolved: IAutoMovieResolvedPhysicalVertices =
        AutoMovieEngineMath.resolveMeshPhysicalVertices(input);
      const degenerate: number[] =
        AutoMovieEngineGeometry.weldedDegenerateTriangles(input);
      const sources: (string | null)[] = resolved.vertices.map(
        (identity: number, vertex: number): string | null =>
          input.physicalVertices === undefined ||
          input.physicalVertices.vertices[vertex] === null
            ? null
            : resolved.labels[identity],
      );
      return { indices, vertices: resolved.vertices, sources, degenerate };
    }
    const expected: ICreateMeshPhysicalPartitionMatcherExpected = capture(mesh);
    const sameIndices: (indices: readonly number[]) => boolean = prepareEqual(
      expected.indices,
    );
    const sameVertices: (vertices: readonly number[]) => boolean = prepareEqual(
      expected.vertices,
    );
    const sameSources: (sources: readonly (string | null)[]) => boolean =
      prepareEqual(expected.sources);
    const sameDegenerate: (triangles: readonly number[]) => boolean =
      prepareEqual(expected.degenerate);
    return (candidate: IAutoMovieMesh): boolean => {
      try {
        const actual: ICreateMeshPhysicalPartitionMatcherActual =
          capture(candidate);
        return (
          sameIndices(actual.indices) &&
          sameVertices(actual.vertices) &&
          sameSources(actual.sources) &&
          sameDegenerate(actual.degenerate)
        );
      } catch {
        return false;
      }
    };
  }

  /**
   * Prepare one scalar component of a segment of glTF cubic Hermite
   * interpolation, read by the segment's `u`.
   *
   * `outTangent` belongs to the left key and `inTangent` to the right; both are
   * derivatives per second, so the segment `span` scales them before the
   * Hermite basis is applied. The sampler and every range proof share this
   * evaluator: a validator proving a different polynomial than playback uses is
   * no proof.
   */
  export function prepareCubicHermiteValue(
    left: number,
    outTangent: number,
    right: number,
    inTangent: number,
    span: number,
  ): (u: number) => number {
    return (u: number): number => {
      const u2: number = u * u;
      const u3: number = u2 * u;
      return (
        (2 * u3 - 3 * u2 + 1) * left +
        (u3 - 2 * u2 + u) * span * outTangent +
        (-2 * u3 + 3 * u2) * right +
        (u3 - u2) * span * inTangent
      );
    };
  }

  /**
   * Decompose original rows by cyclic one-sided Jacobi column rotations. The
   * method rotates A and accumulates V; it never forms A transpose A. A common
   * maximum-entry scale protects the ordinary pair dot products. Numerical null
   * columns remain in V, including when there are fewer rows than columns.
   * Their left directions and relative accuracy remain unresolved. This bounded
   * kernel does not implement LAPACK's preconditioning, scaled-pair rotations
   * or high-relative-accuracy guarantees for extreme column disparities. The
   * one-sided construction is described by LAPACK DGESVJ:
   * https://www.netlib.org/lapack/lapack_routine/dgesvj.f
   */
  export function decomposeSingularMatrix(
    rows: readonly (readonly number[])[],
    budget: IAutoMovieSingularMatrixBudget,
  ): IAutoMovieSingularDecomposition {
    const height: number = rows.length;
    const width: number = rows[0]?.length ?? 0;
    if (
      budget.maxEntries < 1 ||
      budget.maxSweeps < 1 ||
      budget.orthogonalityTolerance < 64 * Number.EPSILON ||
      budget.orthogonalityTolerance > 0.01 ||
      height < 1 ||
      width < 1 ||
      height * width > budget.maxEntries ||
      width * width > budget.maxEntries
    )
      throw new Error(
        "singular-matrix: nonempty dimensions and work budgets required",
      );
    let scale: number = 0;
    for (const row of rows) {
      if (row.length !== width)
        throw new Error("singular-matrix: rectangular rows required");
      for (const value of row) {
        scale = Math.max(scale, Math.abs(value));
      }
    }
    const columns: number[][] = Array.from(
      { length: width },
      (_: unknown, column: number): number[] =>
        rows.map((row: readonly number[]): number =>
          scale === 0 ? 0 : row[column]! / scale,
        ),
    );
    const right: number[][] = Array.from(
      { length: width },
      (_: unknown, column: number): number[] =>
        Array.from({ length: width }, (_value: unknown, row: number): number =>
          row === column ? 1 : 0,
        ),
    );
    const nullCutoff: number = 8 * Number.EPSILON * Math.max(height, width);
    function norm(column: readonly number[]): number {
      let value: number = 0;
      for (const entry of column) value = Math.hypot(value, entry);
      return value;
    }
    let sweeps: number = 0;
    let maximumCorrelation: number = 0;
    let converged: boolean = scale === 0 || width === 1;
    for (; sweeps < budget.maxSweeps && !converged; sweeps++) {
      maximumCorrelation = 0;
      let largestSquaredNorm: number = 0;
      for (const column of columns) {
        let squared: number = 0;
        for (const value of column) squared += value * value;
        largestSquaredNorm = Math.max(largestSquaredNorm, squared);
      }
      const inactiveSquared: number =
        largestSquaredNorm * nullCutoff * nullCutoff;
      let rotated: boolean = false;
      for (let first: number = 0; first < width; first++) {
        for (let second: number = first + 1; second < width; second++) {
          const a: number[] = columns[first]!;
          const b: number[] = columns[second]!;
          let aa: number = 0,
            bb: number = 0,
            ab: number = 0;
          for (let row: number = 0; row < height; row++) {
            aa += a[row]! * a[row]!;
            bb += b[row]! * b[row]!;
            ab += a[row]! * b[row]!;
          }
          if (aa <= inactiveSquared || bb <= inactiveSquared) continue;
          const correlation: number =
            Math.abs(ab) / Math.sqrt(aa) / Math.sqrt(bb);
          maximumCorrelation = Math.max(maximumCorrelation, correlation);
          if (correlation <= budget.orthogonalityTolerance) continue;
          const difference: number = bb - aa;
          // The small root of t^2 + ((bb-aa)/ab)t - 1 = 0 avoids
          // a subtraction of nearby values and never needs a squared ratio.
          const denominator: number =
            difference +
            (difference < 0 ? -1 : 1) * Math.hypot(difference, 2 * ab);
          const tangent: number =
            denominator === 0 ? 1 : (2 * ab) / denominator;
          const cosine: number = 1 / Math.hypot(1, tangent);
          const sine: number = cosine * tangent;
          for (let row: number = 0; row < height; row++) {
            const x: number = a[row]!,
              y: number = b[row]!;
            a[row] = cosine * x - sine * y;
            b[row] = sine * x + cosine * y;
          }
          for (let row: number = 0; row < width; row++) {
            const x: number = right[first]![row]!,
              y: number = right[second]![row]!;
            right[first]![row] = cosine * x - sine * y;
            right[second]![row] = sine * x + cosine * y;
          }
          rotated = true;
        }
      }
      converged = !rotated;
    }
    if (!converged)
      throw new Error("singular-matrix: orthogonality sweep budget exhausted");
    const lengths: number[] = columns.map(norm);
    const order: number[] = Array.from(
      { length: width },
      (_: unknown, index: number): number => index,
    ).sort(
      (a: number, b: number): number => lengths[b]! - lengths[a]! || a - b,
    );
    const singularValues: number[] = order.map(
      (column: number): number => lengths[column]! * scale,
    );
    // Column lengths of finite entries, rescaled, can overflow binary64.
    if (singularValues.some(AutoMovieEngineMath.overflowsBinary64))
      throw new Error("singular-matrix: singular values are not representable");
    const leftColumns: number[][] = [];
    const rightColumns: number[][] = [];
    for (const column of order) {
      let anchor: number = 0;
      for (let row: number = 1; row < width; row++)
        if (Math.abs(right[column]![row]!) > Math.abs(right[column]![anchor]!))
          anchor = row;
      const sign: number = right[column]![anchor]! < 0 ? -1 : 1;
      rightColumns.push(
        right[column]!.map((value: number): number => sign * value),
      );
      leftColumns.push(
        columns[column]!.map((value: number): number =>
          lengths[column] === 0 ? 0 : (sign * value) / lengths[column]!,
        ),
      );
    }
    let errorNorm: number = 0,
      originalNorm: number = 0;
    for (let row: number = 0; row < height; row++) {
      for (let column: number = 0; column < width; column++) {
        let reconstructed: number = 0;
        for (let index: number = 0; index < width; index++)
          reconstructed +=
            leftColumns[index]![row]! *
            lengths[order[index]!]! *
            rightColumns[index]![column]!;
        const original: number = scale === 0 ? 0 : rows[row]![column]! / scale;
        errorNorm = Math.hypot(errorNorm, reconstructed - original);
        originalNorm = Math.hypot(originalNorm, original);
      }
    }
    const relativeResidual: number =
      originalNorm === 0 ? 0 : errorNorm / originalNorm;
    if (relativeResidual > 8 * budget.orthogonalityTolerance)
      throw new Error(
        "singular-matrix: measured reconstruction residual exceeds budget",
      );
    return {
      singularValues,
      leftColumns,
      rightColumns,
      numericalRank: lengths.filter(
        (value: number): boolean => value > nullCutoff * lengths[order[0]!]!,
      ).length,
      relativeNullCutoff: nullCutoff,
      sweeps,
      orthogonalityTolerance: budget.orthogonalityTolerance,
      maximumActiveColumnCorrelation: maximumCorrelation,
      relativeReconstructionResidual: relativeResidual,
    };
  }

  /**
   * Evaluate the determinant of a finite row-major 3 by 3 matrix.
   *
   * The returned binary64 value preserves the sign of the exact determinant of
   * the supplied numbers. The magnitude is approximate. Zero means exact
   * cancellation.
   *
   * @param matrix Nine finite components in row-major order.
   * @returns The signed determinant in cubed input units for a common unit.
   * @throws Error for an incorrect length, or a determinant that is zero or
   *   overflows.
   */
  export function determinantMatrix3(matrix: readonly number[]): number {
    if (matrix.length !== 9)
      throw new Error("A complete row-major 3 by 3 matrix is required");
    let value: number = 0,
      permanent: number = 0;
    const minimumNormal: number = 2 ** -1022;
    let filterSafe: boolean = true;
    for (const indices of DETERMINANT_PRODUCTS) {
      const a: number = matrix[indices[0]],
        b: number = matrix[indices[1]],
        c: number = matrix[indices[2]];
      const pair: number = a * b,
        product: number = pair * c;
      value += indices[3] * product;
      permanent += Math.abs(product);
      // A lost intermediate product can become significant after multiplication
      // by c. A normal total permanent alone cannot bound that missing term.
      if (
        a !== 0 &&
        b !== 0 &&
        c !== 0 &&
        (Math.abs(pair) < minimumNormal || Math.abs(product) < minimumNormal)
      )
        filterSafe = false;
    }
    if (
      filterSafe &&
      permanent >= minimumNormal &&
      Math.abs(value) > 64 * Number.EPSILON * permanent
    )
      return value;
    const exact: IDeterminantMatrix3ExactItem[] = [];
    for (const indices of DETERMINANT_PRODUCTS) {
      // A zero factor makes this exact product zero, even if another product
      // overflows or underflows.
      if (
        matrix[indices[0]] === 0 ||
        matrix[indices[1]] === 0 ||
        matrix[indices[2]] === 0
      )
        continue;
      const a: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(matrix[indices[0]]);
      const b: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(matrix[indices[1]]);
      const c: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(matrix[indices[2]]);
      exact.push({
        integer:
          BigInt(indices[3]) * a.significand * b.significand * c.significand,
        exponent: a.exponent + b.exponent + c.exponent,
      });
    }
    if (!exact.length) return 0;
    const exponent: number = Math.min(
      ...exact.map(
        (term: IDeterminantMatrix3ExactItem): number => term.exponent,
      ),
    );
    const sum: bigint = exact.reduce(
      (total: bigint, term: IDeterminantMatrix3ExactItem): bigint =>
        total + (term.integer << BigInt(term.exponent - exponent)),
      0n,
    );
    if (sum === 0n) return 0;
    const sign: number = sum < 0n ? -1 : 1;
    const magnitude: bigint = sum < 0n ? -sum : sum;
    const shift: number = Math.max(0, magnitude.toString(2).length - 53);
    const leading: number = Number(magnitude >> BigInt(shift));
    const power: number = exponent + shift;
    const converted: number =
      sign *
      (power < -1022
        ? leading * 2 ** -1022 * 2 ** (power + 1022)
        : leading * 2 ** power);
    if (converted === 0 || AutoMovieEngineMath.overflowsBinary64(converted))
      throw new Error(
        "The nonzero determinant magnitude is outside binary64 range",
      );
    return converted;
  }

  /**
   * Apply ten bounded Ruiz diagonal equilibration passes to a copy of a conic
   * program, which is returned.
   * The change x=D_xhat, z=E_zhat/c is invertible; it alters neither the
   * authored objective nor constraints. Original-coordinate residuals undo
   * every scale. Bounds and pass count retain the preceding Clarabel
   * configuration.
   *
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/problemdata.rs}
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/settings.rs}
   */
  export function equilibrateQuadraticProgram(
    program: QuadraticData,
  ): QuadraticData {
    return equilibrateQuadraticCoefficients(program);
  }

  /**
   * Prepare the fit of a proper rotation and translation from the vertices of a
   * reference mesh to the corresponding ones of a target, which the reader
   * takes.
   * The facial basis builder uses this to perform a shape-edited rigid
   * component without allowing expression targets to scale, shear or reflect
   * its geometry. Inputs are flat XYZ buffers in the same units, and a
   * nonempty, unique selection indexes both. Selected coordinates must exist
   * and be finite. The inputs are read without modification. Unrepresentable
   * centring throws. Apply the returned rotation to a point minus
   * referenceCenter, then add targetCenter. Centered application avoids
   * cancellation between a large translation and a rotated absolute
   * coordinate.
   *
   * Horn's absolute-orientation method (JOSA A 4, 1987, pp. 629??42, section 4)
   * maximizes q^T N q for a unit quaternion. N is symmetric 4 by 4; its largest
   * eigenvector gives the least-squares proper rotation. Scale is fixed at one.
   * Cyclic Jacobi rotations diagonalize N to floating precision. Normalizing
   * the centered clouds before their products keeps covariance representable
   * across coordinate scales; normalizing covariance stabilizes the solve.
   * Repeated maximal eigenvalues have multiple optimal rotations; the fixed
   * sweep and first-maximum ordering select one deterministically. A collapsed
   * covariance selects identity and the centroid translation. This fit is
   * geometric, and establishes neither a physiological joint trajectory nor
   * nonpenetration.
   */
  export function prepareFitRigidMeshTransform(
    reference: readonly number[],
    vertices: readonly number[],
  ): (target: readonly number[]) => IAutoMovieFitRigidMeshTransform.IResult {
    if (
      reference.length % 3 !== 0 ||
      vertices.length === 0 ||
      vertices.some(
        (vertex: number, at: number): boolean =>
          Number.isNaN(vertex) || repeats(vertices, vertex, at),
      ) ||
      vertices.some((v: number): boolean => v < 0 || v * 3 >= reference.length)
    )
      throw new Error(
        "Rigid fitting needs aligned XYZ and distinct resident vertices.",
      );
    const a: number[] = rigidCentroid(reference, vertices);
    // Positive uniform rescaling of either cloud leaves the maximizing rotation
    // unchanged. Normalize before multiplication to avoid overflow and underflow.
    const referenceScale: number = rigidScale(reference, vertices, a);
    const referenceDivisor: number = referenceScale === 0 ? 1 : referenceScale;
    return (
      target: readonly number[],
    ): IAutoMovieFitRigidMeshTransform.IResult => {
      if (reference.length !== target.length)
        throw new Error(
          "Rigid fitting needs aligned XYZ and distinct resident vertices.",
        );
      const b: number[] = rigidCentroid(target, vertices);
      const targetScale: number = rigidScale(target, vertices, b);
      const targetDivisor: number = targetScale === 0 ? 1 : targetScale;
      const h: number[] = new Array<number>(9).fill(0);
      for (const vertex of vertices)
        for (let i: number = 0; i < 3; i++)
          for (let j: number = 0; j < 3; j++)
            h[3 * i + j] +=
              ((reference[3 * vertex + i] - a[i]) / referenceDivisor) *
              ((target[3 * vertex + j] - b[j]) / targetDivisor);
      const scale: number = Math.max(...h.map(Math.abs));
      const divisor: number = scale === 0 ? 1 : scale;
      const [xx, xy, xz, yx, yy, yz, zx, zy, zz]: number[] = h.map(
        (x: number): number => x / divisor,
      );
      // Scalar-first quaternion convention here; convert to glTF order on return.
      const n: number[] = [
        xx + yy + zz,
        yz - zy,
        zx - xz,
        xy - yx,
        yz - zy,
        xx - yy - zz,
        xy + yx,
        zx + xz,
        zx - xz,
        xy + yx,
        -xx + yy - zz,
        yz + zy,
        xy - yx,
        zx + xz,
        yz + zy,
        -xx - yy + zz,
      ];
      const vectors: number[] = [
        1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
      ];
      for (let sweep: number = 0; sweep < 24; sweep++) {
        let changed: boolean = false;
        for (let p: number = 0; p < 4; p++)
          for (let q: number = p + 1; q < 4; q++) {
            const pq: number = n[4 * p + q];
            if (Math.abs(pq) <= Number.EPSILON) continue;
            changed = true;
            const pp: number = n[4 * p + p];
            const qq: number = n[4 * q + q];
            const angle: number = Math.atan2(2 * pq, qq - pp) / 2;
            const c: number = Math.cos(angle);
            const s: number = Math.sin(angle);
            for (let k: number = 0; k < 4; k++) {
              if (k !== p && k !== q) {
                const kp: number = n[4 * k + p];
                const kq: number = n[4 * k + q];
                n[4 * k + p] = c * kp - s * kq;
                n[4 * p + k] = n[4 * k + p];
                n[4 * k + q] = s * kp + c * kq;
                n[4 * q + k] = n[4 * k + q];
              }
              const vp: number = vectors[4 * k + p];
              const vq: number = vectors[4 * k + q];
              vectors[4 * k + p] = c * vp - s * vq;
              vectors[4 * k + q] = s * vp + c * vq;
            }
            n[4 * p + p] = c * c * pp - 2 * s * c * pq + s * s * qq;
            n[4 * q + q] = s * s * pp + 2 * s * c * pq + c * c * qq;
            n[4 * p + q] = 0;
            n[4 * q + p] = 0;
          }
        if (!changed) break;
      }
      let largest: number = 0;
      for (let i: number = 1; i < 4; i++)
        if (n[4 * i + i] > n[4 * largest + largest]) largest = i;
      return {
        rotation: AutoMovieEngineQuaternion.normalize({
          w: vectors[largest],
          x: vectors[4 + largest],
          y: vectors[8 + largest],
          z: vectors[12 + largest],
        }),
        referenceCenter: { x: a[0], y: a[1], z: a[2] },
        targetCenter: { x: b[0], y: b[1], z: b[2] },
      };
    };
  }

  /**
   * A represented triangle seat from three admitted barycentric coefficients.
   * The coefficient sum's outward addition enclosure must contain one; negative
   * or wrong-sized inputs refuse. Producer coefficients round, so exact
   * rational equality is not required. Coefficients are not renormalized: the
   * established three multiply/add source seat remains bit-identical.
   * Attachment registration accounts for its represented departure from the
   * ideal plane. Current geometry and seating consume the same multiplication
   * order. Points and weights remain caller-owned and the returned metre vector
   * is owned.
   */
  export function interpolateTrianglePoint(
    points: readonly IAutoMovieVector3[],
    weights: readonly number[],
  ): IAutoMovieVector3 {
    if (
      points.length !== 3 ||
      weights.length !== 3 ||
      weights.some((w: number): boolean => w < 0)
    )
      throw new Error(
        "Triangle seating requires three points and nonnegative weights.",
      );
    let low: number = 0,
      high: number = 0;
    for (const weight of weights) {
      low = AutoMovieEngineMath.adjacentFloat64(low + weight, false);
      high = AutoMovieEngineMath.adjacentFloat64(high + weight, true);
    }
    if (low > 1 || high < 1)
      throw new Error(
        "Triangle seating weights need a represented unit-sum enclosure.",
      );
    const point: IAutoMovieVector3 = points.reduce(
      (
        sum: IAutoMovieVector3,
        p: IAutoMovieVector3,
        at: number,
      ): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          sum,
          AutoMovieEngineVector3.scale(p, weights[at]),
        ),
      AutoMovieEngineVector3.create(),
    );
    return point;
  }

  /**
   * Encode linear RGB as a six-digit sRGB display label.
   *
   * Finite components outside [0, 1] clamp to the display gamut. The result is
   * the eight-bit quantized inverse of {@link srgbHexToLinearColor}.
   *
   * @param color Three finite linear RGB components on the normalized scale.
   * @returns A hash followed by six lowercase hexadecimal digits.
   */
  export function linearColorToSrgbHex(
    color: Pick<IAutoMovieColor, "r" | "g" | "b">,
  ): string {
    return `#${srgbHexChannel(color.r)}${srgbHexChannel(color.g)}${srgbHexChannel(color.b)}`;
  }

  /**
   * Measure homogeneous equations and original-coordinate termination
   * quantities. Residual signs are rx=-Px-A'z-q_tau and rz=Ax+s-b_tau. Costs
   * divide by tau and undo objective scaling; infeasibility quantities remain
   * homogeneous. Stable Euclidean norms retain the preceding solver's residual
   * definitions. Product/addition corrections remain through sparse residuals
   * and costs; the gap is formed before the two reported costs round to
   * individual numbers.
   *
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/residuals.rs}
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/info.rs}
   */
  export function measureQuadraticState(
    data: QuadraticData,
    state: IAutoMovieQuadraticState,
  ): IAutoMovieMeasureQuadraticState.IResult {
    return measureQuadraticIterate(data, state, createQuadraticResiduals(data));
  }

  /**
   * Binary64 midpoint of two finite coordinates, preserving the ordinary
   * summed-half expression whenever its sum is representable.
   *
   * A same-sign pair past half the largest double can overflow on addition
   * although its midpoint is finite. Only that case uses left plus half the
   * difference; opposite-sign pairs cannot overflow the sum. The result is
   * rounded arithmetic, not an exact-real enclosure.
   */
  export function midpoint(left: number, right: number): number {
    const half: number = Number.MAX_VALUE / 2;
    const overflows: boolean =
      (left > half && right > half) || (left < -half && right < -half);
    return overflows ? left + (right - left) / 2 : (left + right) / 2;
  }

  /**
   * Minimize half ||sum(lambda_i_a_i)||^2 + sum(lambda_i_b_i) on the simplex.
   * Pairwise Frank-Wolfe transfers mass from the most expensive occupied atom
   * to the cheapest atom, with exact quadratic line search and complete
   * pricing. Lacoste-Julien and Jaggi (2015), Algorithm 2, describes the
   * pairwise update. Exact-arithmetic pricing bounds convex objective error,
   * not parameter error. Computed gaps include measured simplex-mass
   * correction, but are not interval certificates of all dot-product rounding
   * at a requested sub-ulp target.
   */
  export function minimizeSimplexQuadratic(
    width: number,
    atoms: readonly IAutoMovieSimplexAtom[],
    tolerance: number,
    budget: IAutoMovieSimplexBudget,
    charge: (work: number) => void = (): void => {},
  ): IAutoMovieSimplexMinimum {
    if (
      width < 1 ||
      atoms.length < 1 ||
      tolerance <= 0 ||
      ![budget?.maxIterations, budget?.maxEntries, budget?.maxWork].every(
        (value: number): boolean => value > 0,
      ) ||
      atoms.length > budget.maxWork
    )
      throw new Error(
        "simplex-quadratic: bounded dimensions and tolerance required",
      );
    let work: number = 0;
    function spend(amount: number): number {
      charge(amount);
      return amount;
    }
    work += spend(atoms.length);
    const coefficients: number = atoms.reduce(
      (sum: number, atom: IAutoMovieSimplexAtom): number =>
        sum + atom.indices.length,
      0,
    );
    const retained: number = 2 * coefficients + 3 * atoms.length + width;
    // Conservative logical scalar visits include sparse indices, coefficients,
    // aggregate read/write, pricing and complete overflow checks, not just products.
    const admission: number = 16 * coefficients + 8 * atoms.length;
    const initialization: number = width + 2 * atoms.length + 1;
    const passWork: number = 16 * coefficients + 20 * atoms.length + 8 * width;
    const transferWork: number = 16 * coefficients + 16;
    if (
      ![retained, admission, initialization, passWork, transferWork].every(
        (value: number): boolean => value > 0,
      ) ||
      coefficients < 0 ||
      retained > budget.maxEntries ||
      admission + initialization + passWork > budget.maxWork
    )
      throw new Error(
        "simplex-quadratic: bounded dimensions and tolerance required",
      );
    work += spend(admission - work);
    for (const atom of atoms) {
      if (atom.values.length !== atom.indices.length)
        throw new Error("simplex-quadratic: sparse atom required");
      for (let at: number = 0; at < atom.indices.length; at++)
        if (
          atom.indices[at]! < 0 ||
          atom.indices[at]! >= width ||
          (at > 0 && atom.indices[at]! <= atom.indices[at - 1]!)
        )
          throw new Error(
            "simplex-quadratic: sorted unique coordinates required",
          );
    }
    work += spend(initialization);
    const weights: number[] = new Array<number>(atoms.length).fill(0);
    const aggregate: number[] = new Array<number>(width).fill(0);
    const prices: number[] = new Array<number>(atoms.length).fill(0);
    weights[0] = 1;
    let iterations: number = 0;
    for (;;) {
      work += spend(passWork);
      const mass: number = weights.reduce(
        (sum: number, value: number): number => sum + value,
        0,
      );
      if (mass <= 0)
        throw new Error("simplex-quadratic: nonrepresentable simplex mass");
      for (let at: number = 0; at < weights.length; at++) weights[at]! /= mass;
      aggregate.fill(0);
      let affine: number = 0;
      for (let at: number = 0; at < atoms.length; at++) {
        const atom: IAutoMovieSimplexAtom = atoms[at]!;
        affine += weights[at]! * atom.offset;
        for (let entry: number = 0; entry < atom.indices.length; entry++)
          aggregate[atom.indices[entry]!]! +=
            weights[at]! * atom.values[entry]!;
      }
      let entering: number = 0,
        leaving: number = 0;
      for (let at: number = 0; at < atoms.length; at++) {
        const atom: IAutoMovieSimplexAtom = atoms[at]!;
        prices[at] = atom.indices.reduce(
          (sum: number, axis: number, entry: number): number =>
            sum + atom.values[entry]! * aggregate[axis]!,
          atom.offset,
        );
        if (prices[at]! < prices[entering]!) entering = at;
        if (
          weights[at]! > 0 &&
          (weights[leaving] === 0 || prices[at]! > prices[leaving]!)
        )
          leaving = at;
      }
      const objective: number =
        0.5 *
          aggregate.reduce(
            (sum: number, value: number): number => sum + value * value,
            0,
          ) +
        affine;
      const simplexResidual: number = Math.abs(
        weights.reduce((sum: number, value: number): number => sum + value, 0) -
          1,
      );
      const gapMassAllowance: number =
        simplexResidual * Math.abs(prices[entering]!);
      const gap: number = weights.reduce(
        (sum: number, value: number, at: number): number =>
          sum + value * (prices[at]! - prices[entering]!),
        gapMassAllowance,
      );

      let termination: IAutoMovieSimplexMinimum["termination"] | null =
        gap <= tolerance &&
        simplexResidual <= 64 * Number.EPSILON * atoms.length
          ? "gap"
          : iterations === budget.maxIterations
            ? "iteration-budget"
            : work + transferWork + passWork > budget.maxWork
              ? "work-budget"
              : null;
      if (gap < 0)
        throw new Error("simplex-quadratic: inconsistent simplex pricing");
      if (termination !== null)
        return {
          weights,
          aggregate,
          objective,
          minimumPrice: prices[entering]!,
          gap,
          gapMassAllowance,
          simplexResidual,
          converged: termination === "gap",
          termination,
          iterations,
          work,
        };
      work += spend(transferWork);
      const first: IAutoMovieSimplexAtom = atoms[entering]!;
      const second: IAutoMovieSimplexAtom = atoms[leaving]!;
      let norm: number = 0,
        a: number = 0,
        b: number = 0;
      while (a < first.indices.length || b < second.indices.length) {
        const ai: number = first.indices[a] ?? Infinity;
        const bi: number = second.indices[b] ?? Infinity;
        const difference: number =
          ai === bi
            ? first.values[a++]! - second.values[b++]!
            : ai < bi
              ? first.values[a++]!
              : -second.values[b++]!;
        norm = Math.hypot(norm, difference);
      }
      const slope: number = prices[leaving]! - prices[entering]!;
      const fraction: number =
        norm === 0
          ? weights[leaving]!
          : Math.min(weights[leaving]!, slope / norm / norm);
      if (
        fraction <= 0 ||
        weights[entering]! + fraction === weights[entering]!
      ) {
        termination = "stalled";
        return {
          weights,
          aggregate,
          objective,
          minimumPrice: prices[entering]!,
          gap,
          gapMassAllowance,
          simplexResidual,
          converged: false,
          termination,
          iterations,
          work,
        };
      }
      weights[entering]! += fraction;
      weights[leaving]! -= fraction;
      iterations++;
    }
  }

  /**
   * Fold one full safe-integer seed into a domain-separated 32-bit state.
   *
   * Both 32-bit words participate, so values separated by 2^32 remain distinct.
   * The function is pure and stable across effect, combat, formation, and
   * instance-set runtimes.
   */
  export function mixSeed(seed: number, salt: number): number {
    const integer: number = Math.trunc(seed);
    const low: number = integer >>> 0;
    const high: number = Math.floor(integer / 4_294_967_296) >>> 0;
    let value: number = (salt ^ low) >>> 0;
    value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
    value = Math.imul(value ^ (value >>> 15) ^ high, 0x846ca68b);
    return (value ^ (value >>> 16)) >>> 0;
  }

  /**
   * The full-turn alias of an angle nearest an interval: one inside it when any
   * is, the angle itself first; otherwise the alias with the least overshoot,
   * the lower one on a tie. A `null` interval is the immobile one, which admits
   * only 0. No angle is clamped.
   *
   * The nearest alias matters for an interval no alias can hit exactly. An
   * immobile axis admits only 0, and an extraction returns its half turn as 180
   * degrees less a rounding error, so the alternate chart's 360 degrees less
   * that error has no alias at exactly 0; left unaliased it would score a full
   * turn of overshoot and lose a chart choice to a far worse chart, on rounding
   * noise alone.
   *
   * @param range The interval, degrees; `null` for an immobile axis.
   * @returns A reader of the alias of an angle, degrees.
   */
  export function prepareNearestAngleAlias(
    range: IAutoMovieAngleRange | null,
  ): (angle: number) => number {
    const minimum: number = range?.min ?? 0;
    const maximum: number = range?.max ?? 0;
    return (angle: number): number => {
      if (angle >= minimum && angle <= maximum) return angle;
      const first: number = Math.ceil((minimum - angle) / 360);
      const last: number = Math.floor((maximum - angle) / 360);
      if (first <= last)
        return angle + 360 * Math.max(first, Math.min(last, 0));
      // No alias is inside: `last` is the nearest one below the interval and
      // `first` the nearest one above it.
      const below: number = angle + 360 * last;
      const above: number = angle + 360 * first;
      return minimum - below <= above - maximum ? below : above;
    };
  }

  /**
   * Prepare the hull boundary edge nearest to a point, the tip-over axis when an
   * object topples over that edge. A single-vertex hull degenerates to a
   * zero-length edge at that vertex. A reader of an empty hull throws because
   * no boundary edge exists. Endpoints alias the hull's own point records;
   * equal computed distances keep the first declared edge.
   */
  export function prepareNearestHullEdge(
    hull: readonly IAutoMovieVector3[],
  ): (point: IAutoMovieVector3) => IAutoMovieHullEdge {
    if (hull.length === 0)
      return (): never => {
      throw new Error("Nearest hull edge needs a nonempty hull.");
    };
    if (hull.length === 1)
      return (point: IAutoMovieVector3): IAutoMovieHullEdge => ({
        start: hull[0]!,
        end: hull[0]!,
        distance: AutoMovieEngineVector3.horizontalDistance(point, hull[0]!),
      });
    const edges: readonly IPreparedHullEdge[] = hull
      .slice(0, hull.length === 2 ? 1 : hull.length)
      .map((start: IAutoMovieVector3, i: number): IPreparedHullEdge => {
        const end: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
        return {
          start,
          end,
          closest: AutoMovieEngineMath.prepareClosestPointOnSegmentXZ(
            start,
            end,
          ),
        };
      });
    return (point: IAutoMovieVector3): IAutoMovieHullEdge => {
      let best: IAutoMovieHullEdge = {
        start: hull[0]!,
        end: hull[1]!,
        distance: Infinity,
      };
      for (const { start, end, closest } of edges) {
        const distance: number = AutoMovieEngineVector3.horizontalDistance(
          point,
          closest(point),
        );
        if (distance < best.distance) best = { start, end, distance };
      }
      return best;
    };
  }

  /**
   * Deterministic minimum-degree elimination of the sparse symmetric KKT graph.
   * An indexed heap chooses degree then original ordinal; eliminating a vertex
   * joins its remaining neighbors and releases its adjacency. This records fill
   * without allocating a dense N-by-N matrix. Dense fill is still possible for
   * intrinsically dense graphs; the factor's actual nonzeros own that cost.
   */
  export function orderQuadraticMatrix(data: QuadraticData): Int32Array {
    const size: number = data.n + data.m;
    const graph: number[][] = Array.from({ length: size }, (): number[] => []);
    // The last column that joined each row.
    const joined: Int32Array = new Int32Array(data.m).fill(-1);
    for (let column: number = 0; column < data.n; column++)
      for (
        let at: number = data.columns[column]!;
        at < data.columns[column + 1]!;
        at++
      ) {
        if (joined[data.rows[at]!] === column) continue;
        joined[data.rows[at]!] = column;
        const row: number = data.n + data.rows[at]!;
        graph[column]!.push(row);
        graph[row]!.push(column);
      }
    for (const edge of data.edges ?? []) {
      graph[edge.row]!.push(edge.column);
      graph[edge.column]!.push(edge.row);
    }
    const heap: number[] = Array.from(
      { length: size },
      (_: unknown, i: number): number => i,
    );
    const degrees: Int32Array = Int32Array.from(
      graph,
      (neighbors: readonly number[]): number => neighbors.length,
    );
    const positions: Int32Array = Int32Array.from(heap);
    const order: Int32Array = new Int32Array(size);
    // The neighbor walk a vertex was last found in.
    const beside: Int32Array = new Int32Array(size);
    let walk: number = 0;

    const queue: IDegreeHeap = { heap, degrees, positions };
    for (let at: number = (size >>> 1) - 1; at >= 0; at--)
      repairDegreeHeap(queue, at, false);
    for (let step: number = 0; step < size; step++) {
      const id: number = heap[0]!;
      const last: number = heap.pop()!;
      if (heap.length !== 0) {
        heap[0] = last;
        positions[last] = 0;
        repairDegreeHeap(queue, 0, false);
      }
      positions[id] = -1;
      order[step] = id;
      const neighbors: number[] = graph[id]!;
      graph[id] = [];
      for (const neighbor of neighbors) {
        const adjacent: number[] = graph[neighbor]!;
        walk++;
        let kept: number = 0;
        for (const other of adjacent)
          if (other !== id) {
            adjacent[kept++] = other;
            beside[other] = walk;
          }
        adjacent.length = kept;
        for (const other of neighbors)
          if (other !== neighbor && beside[other] !== walk)
            adjacent.push(other);
      }
      for (const neighbor of neighbors) {
        const degree: number = graph[neighbor]!.length;
        if (degrees[neighbor] === degree) continue;
        degrees[neighbor] = degree;
        repairDegreeHeap(queue, positions[neighbor]!, true);
      }
    }
    return order;
  }

  /**
   * Whether one IEEE 754 operation on finite operands overflowed binary64.
   *
   * Rounding a result past `Number.MAX_VALUE` produces a signed infinity (IEEE
   * 754-2019 짠7.4), so a caller tests the result of the operation that can
   * overflow, at that operation, rather than validating its inputs.
   *
   * @param value The rounded result of one sum, difference, product or
   *   quotient.
   * @returns True when the operation overflowed.
   */
  export function overflowsBinary64(value: number): boolean {
    return isBinary64Overflow(value);
  }

  /**
   * Decompose a finite binary64 number exactly into a signed integer
   * significand and a power-of-two exponent.
   *
   * The value equals `significand * 2 ** exponent` without rounding. Normal
   * values include the implicit leading bit; subnormals and both zeros use
   * exponent -1074. Exact predicates place several decompositions on one dyadic
   * grid to compare or combine them with integer arithmetic.
   *
   * @param value A finite number. NaN and infinities have no dyadic value.
   * @returns The exact dyadic decomposition.
   */
  export function decomposeFiniteBinary64(
    value: number,
  ): IAutoMovieBinary64Dyadic {
    const view: DataView = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, value, false);
    const bits: bigint = view.getBigUint64(0, false);
    const biasedExponent: number = Number((bits >> 52n) & 0x7ffn);
    const fraction: bigint = bits & ((1n << 52n) - 1n);
    // IEEE 754 binary64 normals have an implicit leading bit. Subnormals share
    // the least exponent, including signed zero.
    const significand: bigint =
      biasedExponent === 0 ? fraction : fraction | (1n << 52n);
    return {
      significand: bits >> 63n === 0n ? significand : -significand,
      exponent: biasedExponent === 0 ? -1074 : biasedExponent - 1075,
    };
  }

  /**
   * Prepare the distance from a point to a convex hull on the XZ plane: `0` when
   * inside, otherwise the distance to the nearest boundary. Degenerate hulls
   * fall back to the distance to their single vertex (size 1) or segment
   * (size 2).
   */
  export function preparePointHullDistance(
    hull: readonly IAutoMovieVector3[],
  ): (point: IAutoMovieVector3) => number {
    if (hull.length === 0) return (): number => Infinity;
    if (hull.length === 1)
      return (point: IAutoMovieVector3): number =>
        AutoMovieEngineVector3.horizontalDistance(point, hull[0]!);
    const inside: (point: IAutoMovieVector3) => boolean =
      preparePointInHull(hull);
    const nearest: (point: IAutoMovieVector3) => IAutoMovieHullEdge =
      prepareNearestHullEdge(hull);
    return (point: IAutoMovieVector3): number =>
      inside(point) ? 0 : nearest(point).distance;
  }

  /**
   * Prepare whether a point is inside (or on the boundary of) a
   * counter-clockwise hull. Always `false` for a degenerate hull of fewer than
   * three vertices (a point or a segment cannot enclose area).
   */
  export function preparePointInHull(
    hull: readonly IAutoMovieVector3[],
  ): (point: IAutoMovieVector3) => boolean {
    if (hull.length < 3) return (): boolean => false;
    const sides: ((point: IAutoMovieVector3) => number)[] = hull.map(
      (
        corner: IAutoMovieVector3,
        i: number,
      ): ((point: IAutoMovieVector3) => number) =>
        prepareHullSide(corner, hull[(i + 1) % hull.length]!),
    );
    return (point: IAutoMovieVector3): boolean =>
      sides.every(
        (side: (point: IAutoMovieVector3) => number): boolean =>
          !(side(point) < -HULL_SIDE_TOLERANCE),
      );
  }

  /**
   * Prepare a distance reader for one closed segment.
   *
   * Supply finite endpoints and query points in one metre coordinate frame.
   * Preparation captures the endpoints' values. Coincident endpoints give
   * point distance. The scaled projection distinguishes tiny nonzero spans.
   *
   * @returns A reader returning metres from a rounded witness. The reader
   * throws an Error for overflowed differences or distance, or if the scaled
   * squared length of a nonzero segment rounds to zero.
   */
  export function preparePointSegmentDistance(
    start: IAutoMovieVector3,
    end: IAutoMovieVector3,
  ): (point: IAutoMovieVector3) => number {
    return pointSegmentParameter.preparePointSegmentLength(start, end);
  }

  /**
   * Prepare a correction near an unchanged native primal and signed dual. When
   * the independent original-row owner has already admitted feasibility and
   * complementarity, retain that primal and cyclically minimize stationarity's
   * squared Euclidean norm over each signed-dual coordinate. Its box comes from
   * the same original equality, null-bound and complementarity predicate;
   * native multipliers need no initial global clipping. Original full-row KKT
   * alone admits the result, and Euclidean decrease guarantees no infinity-norm
   * success or convergence within the caller's finite work budget.
   *
   * Wright (2015), sections 1.1-1.2, treats box constraints by coordinate
   * indicators and exact scalar minimization: https://arxiv.org/pdf/1502.04759
   * A different native residual signature instead selects joint correction.
   * Neither problem phase names nor particular original rows select the method.
   * Each started dual sweep or working solve consumes that one unchanged
   * budget.
   *
   * The refinement owner supplies exact coefficient groups and their interval
   * intersections. Only identical sparse A rows share an equation:
   * proportional, differently signed or differently scaled rows remain
   * separate. Their active endpoint is the strongest original lower/upper
   * owner, so nested copies cannot demand incompatible endpoint equations for
   * the same affine value.
   *
   * The sum of original signed multipliers is the group multiplier because the
   * coefficients are identical. Corrections preserve that equation and restore
   * its signed multiplier to the original endpoint owner. A point intersection
   * allows a free multiplier: its sign chooses the lower or upper owner,
   * including point intersections formed by separate one-sided inequalities.
   * Every original row stays in independent final admission; grouping is no
   * deleted QP constraint.
   *
   * Joint correction uses a changing independent working basis. Its native
   * start must be feasible on every original row within the unchanged caller
   * threshold; initial inequalities must also be practically active at that
   * threshold. This is an explicit finite-arithmetic premise, not an exact
   * feasible-point theorem. Wrong-sign working multipliers leave the basis;
   * every original row can block a primal step and supply its exact endpoint
   * owner. Structural zero equalities compress exactly; other unresolved
   * dependence refuses without row deletion. QR solves the unchanged PSD
   * objective on the working null space. Flat descent needs a finite
   * original-row blocker; rank uncertainty preserves native state. Each
   * attempted working solve shares the same finite budget as dual sweeps. Gill
   * and Wong (2014), sections 2-3, describe independent working bases,
   * sign-aware changes and blocking constraints:
   * https://www.ccom.ucsd.edu/~peg/papers/genqp.pdf No shifted/penalized
   * feasibility phase, extra native solve or convergence guarantee is supplied
   * here. A trial is adopted only after original full KKT. Before a flat step,
   * a separate working-normal dual estimate is paired with its own affine
   * origin and measured by that same original full-row owner. Nonzero projected
   * scalars introduce no new stopping epsilon. A failed normal candidate
   * neither replaces the live flat state nor supplies optimum sign departures;
   * finite objective and native status remain with the final refiner.
   *
   * @param groups Refiner-owned exact coefficient groups with original endpoint
   *   owners and complete original ordinals; inputs have passed its
   *   intersection check.
   * @param readMerit Original full-row KKT maximum, owned by the refinement
   *   caller.
   * @param readGradient Original stationarity measurement, owned by that
   *   caller.
   * @param readComplementarity Original signed/null/equality predicate, owned
   *   by that caller.
   * @param fixedPrimalEligible Original native feasibility and complementarity
   *   already pass.
   * @throws {Error} When `options.maximumRefinements` is not a nonnegative safe
   *   integer, the budget both correction loops count against.
   */
  export function polishQuadraticProgram(
    input: IAutoMovieSolveQuadraticProgram.IInput,
    native: IAutoMovieSolveQuadraticProgram.IResult,
    options: IAutoMovieQuadraticRefinementOptions,
    groups: readonly IAutoMovieQuadraticRefinementInterval[],
    readMerit: (primal: readonly number[], dual: readonly number[]) => number,
    readGradient: (
      primal: readonly number[],
      dual: readonly number[],
    ) => number[],
    readComplementarity: (
      row: number,
      value: number,
      multiplier: number,
    ) => number,
    fixedPrimalEligible: boolean,
  ): IAutoMovieQuadraticPolishingResult {
    let primal: number[] = native.primal.slice(),
      dual: number[] = native.dual.slice();
    const activeRows: number[][] = [];
    const stepSizes: number[] = [],
      merits: number[] = [];
    const dualUpdates: number[] = [];
    const linearResiduals: number[] = [],
      jointMerits: number[] = [];
    const workingRanks: number[] = [],
      workingChanges: string[] = [];
    const method: "fixed-primal-dual" | "interval-joint" = fixedPrimalEligible
      ? "fixed-primal-dual"
      : "interval-joint";
    let iterations: number = 0,
      dualPasses: number = 0;
    function result(
      reason: string,
      trialPrimal?: readonly number[],
      trialDual?: readonly number[],
    ): IAutoMovieQuadraticPolishingResult {
      return {
        accepted: false,
        primal,
        dual,
        iterations,
        activeRows,
        stepSizes,
        merits,
        method,
        dualPasses,
        dualUpdates,
        linearResiduals,
        jointMerits,
        workingRanks,
        workingChanges,
        trialPrimal: trialPrimal?.slice(),
        trialDual: trialDual?.slice(),
        reason,
      };
    }
    // Every sweep and working solve counts against this one budget, which is
    // what bounds both correction loops; an infinite count would bound
    // neither. The admission is the refinement owner's own rule for the count.
    if (options.maximumRefinements < 0)
      throw new Error(
        "polishAutoMovieQuadraticProgram: maximumRefinements must be a nonnegative safe integer",
      );
    if (native.status !== 1)
      return result("The original native solve is not Solved.");
    if (options.maximumRefinements === 0) {
      return result("The caller supplied no polishing work budget.");
    }
    let merit: number = readMerit(primal, dual);
    if (merit < 0) {
      return result("The original full-row KKT merit is not representable.");
    }
    merits.push(merit);
    if (fixedPrimalEligible) {
      // Already admitted primal/complementarity need no global dual clipping.
      // Each scalar minimizer stays in that original row's complementarity box.
      while (iterations < options.maximumRefinements) {
        iterations++;
        dualPasses++;
        dualUpdates.push(0);
        const gradient: number[] = readGradient(primal, dual);

        for (let at: number = 0; at < input.rows.length; at++) {
          const row: IAutoMovieQuadraticRow = input.rows[at];
          let value: number = 0,
            maximum: number = 0;
          for (let corner: number = 0; corner < row.indices.length; corner++) {
            const coefficient: number = row.weights[corner];
            value += coefficient * primal[row.indices[corner]];
            maximum = Math.max(maximum, Math.abs(coefficient));
          }

          if (maximum === 0) continue;
          let squared: number = 0,
            projection: number = 0;
          for (let corner: number = 0; corner < row.indices.length; corner++) {
            const normalized: number = row.weights[corner] / maximum;
            squared += normalized * normalized;
            projection += normalized * gradient[row.indices[corner]];
          }
          const correction: number = -(projection / squared) / maximum;

          function limit(bound: number | null): number {
            return bound === null
              ? options.tolerance
              : value === bound
                ? Infinity
                : options.tolerance / Math.abs(value - bound);
          }
          const equality: boolean =
            row.lower !== null && row.lower === row.upper;
          const lower: number = equality ? -Infinity : -limit(row.lower);
          const upper: number = equality ? Infinity : limit(row.upper);
          let candidate: number = Math.max(
            lower,
            Math.min(upper, dual[at] + correction),
          );

          if (readComplementarity(at, value, candidate) > options.tolerance) {
            if (candidate === 0) {
              return result(
                "The original complementarity predicate rejects zero dual.",
              );
            }
            // An upward-rounded quotient can cross the original product bound.
            // One adjacent finite Float64 toward zero is independently checked.
            candidate = AutoMovieEngineMath.adjacentFloat64(
              candidate,
              candidate < 0,
            );
            if (readComplementarity(at, value, candidate) > options.tolerance) {
              return result(
                "The rounded original complementarity interval is not representable.",
              );
            }
          }
          const change: number = candidate - dual[at];
          if (change === 0) continue;
          dual[at] = candidate;
          dualUpdates[dualUpdates.length - 1]++;
          // The sparse difference updates the algorithm's working gradient;
          // the refinement owner remeasures the full original formula each pass.
          for (let corner: number = 0; corner < row.indices.length; corner++)
            gradient[row.indices[corner]] += row.weights[corner] * change;
        }
        merit = readMerit(primal, dual);
        merits.push(merit);
        if (merit < 0) {
          return result(
            "The original fixed-primal KKT merit is not representable.",
          );
        }
        if (merit <= options.tolerance) {
          return result(
            "The original fixed-primal full-row KKT reached the caller's threshold.",
          );
        }
        if (dualUpdates[dualUpdates.length - 1] === 0) {
          return result(
            "No represented original signed-dual coordinate changed.",
          );
        }
      }
      return result(
        "The caller's original dual correction work budget was exhausted.",
      );
    }
    function valueOf(
      row: IAutoMovieQuadraticRow,
      values: readonly number[],
    ): number {
      let value: number = 0;
      for (let at: number = 0; at < row.indices.length; at++)
        value += row.weights[at] * values[row.indices[at]];
      return value;
    }
    function feasible(values: readonly number[]): boolean {
      return input.rows.every((row: IAutoMovieQuadraticRow): boolean => {
        const value: number = valueOf(row, values);
        return (
          (row.lower === null || row.lower - value <= options.tolerance) &&
          (row.upper === null || value - row.upper <= options.tolerance)
        );
      });
    }
    if (!feasible(native.primal)) {
      return result("working-set-native-start-not-practically-feasible");
    }
    // The working rows in the order they entered, and each group's own one.
    const working: IWorkingRow[] = [];
    const entered: (IWorkingRow | undefined)[] = groups.map(
      (): undefined => undefined,
    );
    let objectiveScale: number = 1;
    for (const value of input.diagonal)
      objectiveScale = Math.max(objectiveScale, value);
    for (const [place, group] of groups.entries()) {
      const value: number = valueOf(group, native.primal);
      let squared: number = 0;
      for (const coefficient of group.weights)
        squared += coefficient * coefficient;
      const multiplier: number = group.originals.reduce(
        (sum: number, at: number): number => sum + native.dual[at],
        0,
      );
      const shift: number = (multiplier * squared) / objectiveScale;

      const point: boolean =
        group.lower !== null && group.lower === group.upper;
      const lower: boolean =
        group.lower !== null &&
        (point || shift < group.lower - value) &&
        Math.abs(value - group.lower) <= options.tolerance;
      const upper: boolean =
        group.upper !== null &&
        shift > group.upper - value &&
        Math.abs(value - group.upper) <= options.tolerance;
      if (point || lower || upper) {
        const bound: number | null = lower || point ? group.lower : group.upper;
        if (bound === null) {
          return result("working-set-selected-endpoint-is-unbounded");
        }
        const row: IWorkingRow = {
          place,
          group,
          bound,
          owner: lower || point ? group.lowerOwner : group.upperOwner,
          free: point,
        };
        working.push(row);
        entered[place] = row;
      }
    }
    function restoreDual(multipliers: readonly number[]): number[] {
      const restored: number[] = new Array<number>(input.rows.length).fill(0);
      for (const [at, row] of working.entries()) {
        const multiplier: number = multipliers[at];
        const owner: number = row.free
          ? multiplier >= 0
            ? row.group.upperOwner
            : row.group.lowerOwner
          : row.owner;
        restored[owner] += multiplier;
      }
      return restored;
    }
    let trialPrimal: number[] = native.primal.slice();
    let trialDual: number[] = native.dual.slice();
    while (iterations < options.maximumRefinements) {
      activeRows.push(working.map(({ owner }: IWorkingRow): number => owner));
      iterations++;
      const solved: IAutoMovieQuadraticWorkingSetStep =
        AutoMovieEngineMath.solveQuadraticWorkingSetStep(
          input.diagonal,
          input.linear,
          working.map(
            ({ owner }: IWorkingRow): IAutoMovieQuadraticRow =>
              input.rows[owner],
          ),
          working.map(({ bound }: IWorkingRow): number => bound),
          working.map(({ free }: IWorkingRow): boolean => free),
          trialPrimal,
        );
      workingRanks.push(solved.basis.rank);
      if (solved.refusal !== null) {
        return result(solved.refusal, trialPrimal, trialDual);
      }
      const normalOrigin: readonly number[] | null = solved.origin;
      const normalMultipliers: readonly number[] | null = solved.normalDual;
      if (
        solved.flatDirection !== null &&
        normalOrigin !== null &&
        normalMultipliers !== null
      ) {
        const normalDual: number[] = restoreDual(normalMultipliers);
        const normalMerit: number = readMerit(normalOrigin, normalDual);
        if (normalMerit >= 0) {
          jointMerits.push(normalMerit);
          if (normalMerit <= options.tolerance) {
            primal = normalOrigin.slice();
            dual = normalDual.slice();
            merits.push(normalMerit);
            trialPrimal = primal.slice();
            trialDual = dual.slice();
            return result(
              "The original full-row normal candidate reached the caller's threshold.",
              trialPrimal,
              trialDual,
            );
          }
        }
      }
      if (solved.primal === null && solved.flatDirection === null) {
        return result(
          "working-set-no-primal-or-flat-direction",
          trialPrimal,
          trialDual,
        );
      }
      const preceding: readonly number[] = trialPrimal;
      const target: number[] | null = solved.primal;
      const flat: number[] | null = solved.flatDirection;
      let direction: number[];
      if (target !== null)
        direction = target.map(
          (value: number, at: number): number => value - preceding[at],
        );
      else if (flat !== null) direction = flat.slice();
      else {
        return result("working-set-no-direction", trialPrimal, trialDual);
      }

      let step: number = flat === null ? 1 : Infinity;
      let blocking: IWorkingRow | null = null;
      // Working endpoints are enforced by the affine solve; every other endpoint
      // blocks. Every original row independently measures feasibility afterward.
      for (const [place, group] of groups.entries()) {
        if (group.lower !== null && group.lower === group.upper) continue;
        const value: number = valueOf(group, preceding),
          travel: number = valueOf(group, direction);
        const bound: number | null =
          travel < 0 ? group.lower : travel > 0 ? group.upper : null;
        if (bound === null) continue;
        if (entered[place]?.bound === bound) continue;
        const ratio: number = Math.max(0, (bound - value) / travel);
        // A positive infinite quotient is beyond every finite step, not a lost
        // constraint: the original complete-row feasibility is still remeasured.
        if (ratio === Infinity) continue;
        if (ratio < step) {
          step = ratio;
          blocking = {
            place,
            group,
            bound,
            owner: travel < 0 ? group.lowerOwner : group.upperOwner,
            free: false,
          };
        }
      }
      // A flat descent that no endpoint blocks keeps its unbounded step.
      if (step === Infinity) {
        return result(
          "working-set-flat-descent-has-no-finite-blocker",
          trialPrimal,
          trialDual,
        );
      }
      const next: number[] = preceding.map(
        (value: number, at: number): number => value + step * direction[at],
      );
      if (!feasible(next)) {
        return result(
          "working-set-original-row-feasibility-refused",
          trialPrimal,
          trialDual,
        );
      }
      trialPrimal = next;
      stepSizes.push(step);
      if (solved.dual !== null) {
        trialDual = restoreDual(solved.dual);
        const measured: number = readMerit(trialPrimal, trialDual);
        jointMerits.push(measured);
        if (measured < 0) {
          return result(
            "working-set-original-KKT-not-representable",
            trialPrimal,
            trialDual,
          );
        }
        const gradient: number[] = readGradient(trialPrimal, trialDual);
        let residual: number = 0;
        for (const value of gradient)
          residual = Math.max(residual, Math.abs(value));
        for (const { owner, bound } of working)
          residual = Math.max(
            residual,
            Math.abs(valueOf(input.rows[owner], trialPrimal) - bound),
          );
        linearResiduals.push(residual);
        if (measured <= options.tolerance) {
          primal = trialPrimal.slice();
          dual = trialDual.slice();
          merits.push(measured);
          return result(
            "The original full-row working-set KKT reached the caller's threshold.",
            trialPrimal,
            trialDual,
          );
        }
      }
      // At the feasible working optimum, a wrong-sign multiplier releases its
      // inequality. A blocked direction instead adds its blocking endpoint first.
      if (blocking === null && solved.dual !== null) {
        let leaving: number = -1,
          wrong: number = options.tolerance;
        for (const [at, row] of working.entries()) {
          if (row.free) continue;
          const violation: number =
            row.owner === row.group.lowerOwner
              ? solved.dual[at]
              : -solved.dual[at];
          if (violation > wrong) {
            wrong = violation;
            leaving = at;
          }
        }
        if (leaving !== -1) {
          const left: IWorkingRow = working[leaving];
          workingChanges.push("leave-wrong-sign:" + left.owner);
          working.splice(leaving, 1);
          entered[left.place] = undefined;
          continue;
        }
      }
      if (blocking === null) {
        return result(
          "working-set-candidate-failed-original-KKT-without-a-blocker",
          trialPrimal,
          trialDual,
        );
      }
      if (entered[blocking.place] !== undefined) {
        return result(
          "working-set-existing-endpoint-blocked-represented-progress",
          trialPrimal,
          trialDual,
        );
      }
      working.push(blocking);
      entered[blocking.place] = blocking;
      workingChanges.push("enter-blocking:" + blocking.owner);
    }
    return result(
      "The original working-set correction budget was exhausted.",
      trialPrimal,
      trialDual,
    );
  }

  /**
   * Real polynomial roots on the closed unit interval, from ascending
   * coefficients.
   *
   * Derivative roots delimit monotone intervals. A sign-changing interval
   * shrinks by safeguarded Newton steps and bisection, adapted from Ruckig
   * 14c9814, `include/ruckig/roots.hpp`, `shrink_interval` (MIT).
   * When rounding can change a boundary sign, an exact square-free Sturm
   * count on the original coefficients distinguishes tangency from a split.
   */
  export function polynomialUnitRoots(input: readonly number[]): number[] {
    let degree: number = input.length - 1;
    while (degree >= 0 && input[degree] === 0) degree--;
    if (degree <= 0) return [];
    let scale: number = 0;
    for (let i: number = 0; i <= degree; i++)
      scale = Math.max(scale, Math.abs(input[i]!));
    const coefficients: number[] = new Array<number>(degree + 1);
    for (let i: number = 0; i <= degree; i++)
      coefficients[i] = input[i]! / scale;
    const derivative: number[] = new Array<number>(degree);
    for (let i: number = 0; i < degree; i++)
      derivative[i] = (i + 1) * coefficients[i + 1]!;
    const inner: number[] = AutoMovieEngineMath.polynomialUnitRoots(derivative);
    const cuts: number[] = new Array<number>(inner.length + 2);
    cuts[0] = 0;
    for (let i: number = 0; i < inner.length; i++) cuts[i + 1] = inner[i]!;
    cuts[inner.length + 1] = 1;

    // On [0, 1], each scaled coefficient has magnitude at most one.
    // Allow for coefficient division and the two rounded operations per term
    // in Horner's rule. At zero the original constant gives the exact sign.
    const signError: number =
      (4 * degree + 2) * (degree + 1) * Number.EPSILON;
    const boundary: number[] = cuts.map((cut: number): number =>
      cut === 0 ? Math.sign(input[0]!) : horner(coefficients, degree, cut),
    );
    if (
      cuts.some(
        (cut: number, i: number): boolean =>
          cut !== 0 && Math.abs(boundary[i]!) <= signError,
      )
    ) {
      const exact = solveUnitPolynomialRoots.encloseUnitPolynomialRoots(
        input.slice(0, degree + 1).map(MotionKeyFraction.from),
        0,
        1,
        MotionKeyFraction.zero,
        MotionKeyFraction.one,
      );
      const roots: number[] = exact.atStart === 0 ? [0] : [];
      for (const { start, end } of exact.interior)
        roots.push(start + (end - start) / 2);
      if (exact.atEnd === 0) roots.push(1);
      return distinctRoots(roots);
    }
    const roots: number[] = boundary[0] === 0 ? [0] : [];
    for (let i: number = 1; i < cuts.length; i++) {
      let left: number = cuts[i - 1]!;
      let right: number = cuts[i]!;
      let low: number = boundary[i - 1]!;
      const high: number = boundary[i]!;
      if (low === 0 || high === 0 || low > 0 === high > 0) continue;
      let probe: number = left + (right - left) / 2;
      let previousStep: number = right - left;
      for (;;) {
        if (left >= probe || probe >= right) {
          roots.push(probe);
          break;
        }
        const value: number = horner(coefficients, degree, probe);
        if (value === 0) {
          roots.push(probe);
          break;
        }
        if (value > 0 === low > 0) {
          left = probe;
          low = value;
        } else right = probe;
        const correction: number = value / horner(derivative, degree - 1, probe);
        const candidate: number = probe - correction;
        const next: number =
          Math.abs(2 * correction) <= previousStep &&
          candidate > left &&
          candidate < right
            ? candidate
            : left + (right - left) / 2;
        previousStep = Math.abs(next - probe);
        probe = next;
      }
    }
    return distinctRoots(roots);
  }

  /**
   * Return value mod period in [0, period), preserving ordinary
   * already-normalized values; negative zero becomes positive zero.
   *
   * Callers validate their positive period. Computing the remainder once avoids
   * the extra add/subtract of double modulo, which can perturb an in-range
   * serialized continuity phase.
   */
  export function positiveModulo(value: number, period: number): number {
    const remainder: number = value % period;
    const normalized: number = remainder + period * Number(remainder < 0);
    return normalized === period ? 0 : normalized;
  }

  /**
   * Unit quaternion of the rotation whose columns are the orthonormal vectors
   * `x`, `y`, `z` (local axes expressed in world). Shepperd's method: pick the
   * largest diagonal term so the square root never divides by a small number.
   * The result is normalized; the inputs are read only and must already be an
   * orthonormal right-handed frame, which this function does not check.
   */
  export function quaternionFromBasis(
    x: IAutoMovieVector3,
    y: IAutoMovieVector3,
    z: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    return readBasisQuaternion(
      x.x,
      x.y,
      x.z,
      y.x,
      y.y,
      y.z,
      z.x,
      z.y,
      z.z,
      normalizedRecord,
      undefined,
    );
  }

  /**
   * Interior ratios where a component of Quaternion.slerp is stationary.
   *
   * Inputs are admitted nearly unit quaternion keys. A negative endpoint dot
   * negates the second quaternion for the shorter arc. The near-parallel branch
   * shares the sampler's threshold and equality rule. Endpoints and one-sided
   * key boundaries remain the caller's checks; roots have floating precision.
   */
  export function quaternionInterpolationCriticalRatios(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): number[] {
    const left: number[] = [a.x, a.y, a.z, a.w];
    const right: number[] = [b.x, b.y, b.z, b.w];
    let dot: number = left.reduce(
      (sum: number, component: number, index: number): number =>
        sum + component * right[index]!,
      0,
    );
    if (dot < 0) {
      dot = -dot;
      for (let index: number = 0; index < 4; index++)
        right[index] = -right[index]!;
    }
    // Up to one ratio of each component, in their order.
    const found: number[] = [];
    if (dot > AutoMovieEngineQuaternionNlerpDotThreshold) {
      const difference: number[] = right.map(
        (component: number, index: number): number => component - left[index]!,
      );
      const aa: number = left.reduce(
        (sum: number, component: number): number => sum + component * component,
        0,
      );
      const ad: number = left.reduce(
        (sum: number, component: number, index: number): number =>
          sum + component * difference[index]!,
        0,
      );
      const dd: number = difference.reduce(
        (sum: number, component: number): number => sum + component * component,
        0,
      );
      for (let index: number = 0; index < 4; index++) {
        const denominator: number = difference[index]! * ad - left[index]! * dd;
        if (denominator !== 0)
          found.push((left[index]! * ad - difference[index]! * aa) / denominator);
      }
    } else {
      const theta: number = Math.acos(dot);
      const sine: number = Math.sin(theta);
      for (let index: number = 0; index < 4; index++) {
        const cosineCoefficient: number = left[index]!;
        const sineCoefficient: number =
          (right[index]! - cosineCoefficient * dot) / sine;
        let angle: number = Math.atan2(sineCoefficient, cosineCoefficient);
        if (angle <= 0) angle += Math.PI;
        found.push(angle / theta);
      }
    }
    const inside: number[] = found.filter(
      (ratio: number): boolean => ratio > 0 && ratio < 1,
    );
    return inside.filter(
      (ratio: number, at: number): boolean => !repeats(inside, ratio, at),
    );
  }

  /**
   * Compress original least-squares rows by streaming Givens rotations. The
   * returned upper design and transformed right side preserve the variable
   * dependent objective; the remaining orthogonal residual is a constant term.
   * No normal matrix, pivot-based rank claim or inverse is formed. The caller
   * must qualify the compressed original design independently before solving.
   */
  export function reduceQrDesign(
    rows: readonly (readonly number[])[],
    right: readonly number[],
    budget: IAutoMovieQrDesignBudget,
  ): IAutoMovieQrDesignReduction {
    const width: number = rows[0]?.length ?? 0;
    const retainedEntries: number = width * (width + 1);
    const work: number = rows.length * width * (width + 1);
    if (
      width < 1 ||
      rows.length < width ||
      right.length !== rows.length ||
      rows.length * width > budget.maxEntries ||
      retainedEntries > budget.maxEntries ||
      work > budget.maxWork
    )
      throw new Error("qr-design: rectangular rows and bounded work required");
    for (const row of rows)
      if (row.length !== width)
        throw new Error("qr-design: rectangular rows required");
    const upper: number[][] = Array.from({ length: width }, (): number[] =>
      new Array<number>(width + 1).fill(0),
    );
    let orthogonalResidualNorm: number = 0;
    let transformedCells: number = 0;
    for (let at: number = 0; at < rows.length; at++) {
      const incoming: number[] = [...rows[at]!, right[at]!];
      for (let column: number = 0; column < width; column++) {
        const b: number = incoming[column]!;
        if (b === 0) continue;
        const a: number = upper[column]![column]!;
        const norm: number = Math.hypot(a, b);
        if (norm <= 0 || AutoMovieEngineMath.overflowsBinary64(norm))
          throw new Error("qr-design: unrepresentable orthogonal rotation");
        const cosine: number = a / norm;
        const sine: number = b / norm;
        for (let entry: number = column; entry <= width; entry++) {
          const first: number = upper[column]![entry]!;
          const second: number = incoming[entry]!;
          const retained: number = cosine * first + sine * second;
          const remaining: number = -sine * first + cosine * second;
          if (
            AutoMovieEngineMath.overflowsBinary64(retained) ||
            AutoMovieEngineMath.overflowsBinary64(remaining)
          )
            throw new Error("qr-design: unrepresentable transformed cell");
          upper[column]![entry] = retained;
          incoming[entry] = remaining;
          transformedCells++;
        }
        incoming[column] = 0;
      }
      orthogonalResidualNorm = Math.hypot(
        orthogonalResidualNorm,
        incoming[width]!,
      );
      if (AutoMovieEngineMath.overflowsBinary64(orthogonalResidualNorm))
        throw new Error("qr-design: unrepresentable orthogonal residual");
    }
    return {
      rows: upper.map((row: number[]): number[] => row.slice(0, width)),
      right: upper.map((row: number[]): number => row[width]!),
      orthogonalResidualNorm,
      transformedCells,
    };
  }

  /**
   * Polish a Solved native diagonal convex QP in its original coordinates.
   * Exact coefficient copies retain intersected interval metadata; every
   * original row remains in final feasibility, stationarity and complementarity
   * checks. Independently feasible and complementary native values first retain
   * their primal while signed-dual coordinate corrections seek original
   * stationarity. Otherwise exact interval intersections supply compatible
   * active endpoint equations for corrections near the original native primal
   * and signed dual. Only identical coefficients share an equation; every
   * original row and endpoint remains in independent final admission.
   *
   * Only a finite candidate satisfying every original KKT condition at the
   * caller's unchanged tolerance replaces the preceding native primal and dual.
   * Failed or wrongly selected active sets retain the original candidate,
   * native status and actual polishing diagnostics. An AlmostSolved or
   * infeasible native result is never promoted. No extra native solve, slack
   * expansion, objective amplification or permanent ridge is introduced. One
   * selected path owns the caller's existing correction budget; no failed path
   * adds a second budget.
   *
   * Stellato et al. (2020), section 4, describe active-set polishing and
   * correction against the unregularized KKT:
   * https://cse.lab.imtlucca.it/~bemporad/publications/papers/osqp-paper.pdf
   * Float64, finite numerical factors and the existing work budget do not imply
   * uniform accuracy or convergence. Original KKT admission remains independent
   * of downstream geometric, anatomical, Float32 and rendered acceptance.
   */
  export function refineQuadraticProgram(
    input: IAutoMovieSolveQuadraticProgram.IInput,
    initial: IAutoMovieSolveQuadraticProgram.IResult,
    options: IAutoMovieQuadraticRefinementOptions,
  ): IAutoMovieQuadraticRefinementResult {
    AutoMovieEngineMath.admitQuadraticProgram(input);
    const count: number = input.diagonal.length;
    if (
      options.tolerance <= 0 ||
      options.maximumRefinements < 0 ||
      initial.primal.length !== count ||
      initial.dual.length !== input.rows.length
    )
      throw new Error(
        "QP refinement needs complete values and an explicit work budget.",
      );
    const primal: number[] = initial.primal.slice(),
      dual: number[] = initial.dual.slice();

    const groups: IAutoMovieQuadraticRefinementInterval[] =
      refinementIntervals(input);
    const first: IRefineQuadraticProgramFirst = refinementResiduals(
      input,
      primal,
      dual,
    );
    const nativeCalls: IAutoMovieQuadraticRefinementNativeCall[] = [
      {
        status: initial.status,
        iterations: initial.iterations,
        primalResidual: initial.primalResidual,
        dualResidual: initial.dualResidual,
        objective: initial.objective,
        dualObjective: initial.dualObjective,
        gap: Math.abs(initial.objective - initial.dualObjective),
        rows: initial.dual.length,
        primal: initial.status === 1 ? undefined : primal.slice(),
        dual: initial.status === 1 ? undefined : dual.slice(),
      },
    ];
    const base: IAutoMovieQuadraticRefinementResult = {
      primal,
      dual,
      status: initial.status,
      ...first,
      refinements: 0,
      reference: primal.slice(),
      rowGroups: groups.map(
        (group: IAutoMovieQuadraticRefinementInterval): number[] =>
          group.originals.slice(),
      ),
      nativeCalls,
    };
    function admits(reading: IRefineQuadraticProgramAdmitsReading): boolean {
      return (
        reading.maximumViolation <= options.tolerance &&
        reading.stationarityResidual <= options.tolerance &&
        reading.complementarityResidual <= options.tolerance
      );
    }
    if (
      initial.status !== 1 ||
      options.maximumRefinements === 0 ||
      admits(first)
    )
      return base;
    const polishing: IAutoMovieQuadraticPolishingResult =
      AutoMovieEngineMath.polishQuadraticProgram(
        input,
        initial,
        options,
        groups,
        (
          candidatePrimal: readonly number[],
          candidateDual: readonly number[],
        ): number => {
          const reading: IRefineQuadraticProgramReading = refinementResiduals(
            input,
            candidatePrimal,
            candidateDual,
          );
          return Math.max(
            reading.maximumViolation,
            reading.stationarityResidual,
            reading.complementarityResidual,
          );
        },
        (
          candidatePrimal: readonly number[],
          candidateDual: readonly number[],
        ): number[] =>
          refinementGradient(input, candidatePrimal, candidateDual),
        (row: number, value: number, multiplier: number): number =>
          refinementComplementarity(input.rows[row], value, multiplier),
        first.maximumViolation <= options.tolerance &&
          first.complementarityResidual <= options.tolerance,
      );
    base.refinements = polishing.iterations;
    const measured: IRefineQuadraticProgramMeasured = refinementResiduals(
      input,
      polishing.primal,
      polishing.dual,
    );
    if (admits(measured)) {
      polishing.accepted = true;
      polishing.reason = "Every original numerical KKT condition passed.";
      return {
        ...base,
        primal: polishing.primal.slice(),
        dual: polishing.dual.slice(),
        ...measured,
        polishing,
      };
    }
    return { ...base, polishing };
  }

  /**
   * Resolve actual source-point aliases and current-position legacy vertices.
   * Source pairs are interned in first render occurrence order, independently
   * of ID magnitude or table order. Legacy labels use the existing nanometre
   * grid and never share an identity with an explicit source point. Each source
   * alias must agree on that same grid in the mesh's local metre frame.
   *
   * Omitted correspondence delegates exactly to position welding. Explicit
   * correspondence needs dense aligned arrays, finite XYZ, nonblank domains,
   * safe nonnegative IDs and resident source references. Malformed metadata or
   * separated aliases throw a named physicalVertices refusal; no fallback hides
   * the declaration. Unused and repeated valid source rows are harmless.
   * Returned arrays are owned. Geometry, indices, areas and intersections
   * remain their independent owners' obligations, not a promise of this
   * equivalence.
   */
  export function resolveMeshPhysicalVertices(
    mesh: Pick<IAutoMovieMesh, "positions" | "physicalVertices">,
  ): IAutoMovieResolvedPhysicalVertices {
    const metadata: IAutoMovieMeshPhysicalVertices | undefined =
      mesh.physicalVertices;
    if (metadata === undefined)
      return AutoMovieEngineMath.weldMeshVertices(mesh.positions);
    function refuse(reason: string): never {
      throw new Error(`Mesh physicalVertices ${reason}.`);
    }
    if (mesh.positions.length % 3 !== 0) refuse("needs complete XYZ positions");
    if (metadata === null) refuse("needs source and vertex arrays");
    if (metadata.vertices.length !== mesh.positions.length / 3)
      refuse("needs one source reference or null per render vertex");
    const keys: string[] = [];
    for (const source of metadata.sources) {
      if (source.id < 0 || source.id > Number.MAX_SAFE_INTEGER)
        refuse("sources need nonnegative safe integer IDs");
      keys.push(`source:${JSON.stringify([source.domain, source.id])}`);
    }
    const coordinates: IResolveMeshPhysicalVerticesCoordinates =
      AutoMovieEngineMath.weldMeshVertices(mesh.positions);
    const labels: string[] = [];
    const vertices: number[] = [];
    // The first source with each source's key, and each such source's cell and
    // identity; a vertex without a source takes its cell's identity.
    const first: number[] = firstOccurrences(keys);
    const sourceCells: (number | undefined)[] = [];
    const sourceIdentities: (number | undefined)[] = [];
    const cellIdentities: (number | undefined)[] = [];
    for (let vertex: number = 0; vertex < metadata.vertices.length; vertex++) {
      const reference: number | null = metadata.vertices[vertex];
      if (reference !== null && (reference < 0 || reference >= keys.length))
        refuse(
          `vertices[${vertex}] must be null or a resident source reference`,
        );
      const cell: number = coordinates.vertices[vertex];
      const source: number = reference === null ? -1 : first[reference];
      if (source >= 0) {
        const previous: number | undefined = sourceCells[source];
        if (previous !== undefined && previous !== cell)
          refuse(
            `source ${keys[source]} aliases disagree on the coordinate grid`,
          );
        sourceCells[source] = cell;
      }
      const known: number | undefined =
        source < 0 ? cellIdentities[cell] : sourceIdentities[source];
      vertices.push(known ?? labels.length);
      if (known !== undefined) continue;
      if (source < 0) cellIdentities[cell] = labels.length;
      else sourceIdentities[source] = labels.length;
      labels.push(
        source < 0 ? `legacy:${coordinates.labels[cell]}` : keys[source],
      );
    }
    return { labels, vertices };
  }

  /**
   * Finite WORLD rigid-frame velocities over a positive interval: translation
   * secant in metres/second and shortest-arc rotation secant in radians/second.
   * Both frames must describe the same rigid identity in WORLD coordinates. The
   * caller owns deterministic actual sampling and selects one continuous
   * branch; these two frames cannot reveal intervening turns, constraints or
   * impacts. This is not an instantaneous derivative or a momentum estimate.
   *
   * Rotation admission uses the engine's existing 1e-6 unit-norm rule. Admitted
   * rotations are normalized into private copies for the logarithm. A computed
   * relative quaternion with exactly zero scalar component refuses because its
   * half-turn has two equally short axes. Nonpositive time, invalid components
   * or unrepresentable arithmetic throw RangeError without changing either
   * input. Scale is outside this rigid frame observation; a deforming point
   * needs its own actual point samples.
   */
  export function rigidTransformVelocity(
    previous: Readonly<Pick<IAutoMovieTransform, "translation" | "rotation">>,
    current: Readonly<Pick<IAutoMovieTransform, "translation" | "rotation">>,
    elapsedSeconds: number,
  ): IAutoMovieRigidTransformVelocity.IResult {
    if (elapsedSeconds <= 0)
      throw new RangeError("Rigid velocity requires positive seconds");

    const admission: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    for (const frame of [previous, current]) {
      admission.unitQuaternion("rotation", frame.rotation, "WORLD rotation");
    }
    if (admission.items.length !== 0)
      throw new RangeError(
        "Rigid velocity requires translations and unit rotations",
      );

    // Left composition expresses the logarithm about WORLD axes, not old local axes.
    const relative: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        current.rotation,
        AutoMovieEngineQuaternion.inverse(previous.rotation),
      ),
    );
    if (relative.w === 0)
      throw new RangeError(
        "Rigid velocity cannot choose an exact half-turn branch",
      );
    const sign: number = relative.w < 0 ? -1 : 1;
    const imaginary: IAutoMovieVector3 = {
      x: relative.x * sign,
      y: relative.y * sign,
      z: relative.z * sign,
    };
    const sine: number = Math.hypot(imaginary.x, imaginary.y, imaginary.z);
    const angle: number = 2 * Math.atan2(sine, relative.w * sign);
    const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      current.translation,
      previous.translation,
    );

    // Divide components last so stationary frames also support subnormal intervals.
    const linear: IAutoMovieVector3 = {
      x: displacement.x / elapsedSeconds,
      y: displacement.y / elapsedSeconds,
      z: displacement.z / elapsedSeconds,
    };
    const angular: IAutoMovieVector3 =
      sine === 0
        ? { x: 0, y: 0, z: 0 }
        : {
            x: ((imaginary.x / sine) * angle) / elapsedSeconds,
            y: ((imaginary.y / sine) * angle) / elapsedSeconds,
            z: ((imaginary.z / sine) * angle) / elapsedSeconds,
          };
    // The displacement and the quotients by a subnormal interval can overflow.
    if (
      AutoMovieEngineMath.overflowsBinary64(linear.x) ||
      AutoMovieEngineMath.overflowsBinary64(linear.y) ||
      AutoMovieEngineMath.overflowsBinary64(linear.z) ||
      AutoMovieEngineMath.overflowsBinary64(angular.x) ||
      AutoMovieEngineMath.overflowsBinary64(angular.y) ||
      AutoMovieEngineMath.overflowsBinary64(angular.z)
    )
      throw new RangeError("Rigid velocity arithmetic is not representable");
    return { linear, angular };
  }

  /**
   * Quote a measurement at three decimal places, such as millimetres of
   * distance or milliseconds of time, using binary64 scaling and Math.round.
   *
   * The result is for prose, with the rounding of the scaled binary64 value
   * rather than exact decimal arithmetic. Very large magnitudes may print in
   * scientific notation.
   *
   * @param value Measurement to quote.
   * @returns Math.round(value * 1000) / 1000 when the scaled value is
   *   representable; otherwise a finite input is already coarser than the
   *   requested decimal precision and is returned unchanged.
   */
  export function roundToThousandths(value: number): number {
    // A value past a thousandth of the largest double has no thousandths.
    return Math.abs(value) > Number.MAX_VALUE / 1_000
      ? value
      : Math.round(value * 1_000) / 1_000;
  }

  /**
   * Return one deterministic half-open [0, 1) sample from ordered seed parts.
   *
   * Callers must include a stable domain constant when the same identities feed
   * independent decisions such as misfire, hit, scale, or palette.
   */
  export function seededValue(...values: number[]): number {
    let state: number = 0x9e3779b9;
    for (const value of values)
      state = AutoMovieEngineMath.mixSeed(value, state);
    state = (state + 0x6d2b79f5) >>> 0;
    let output: number = state;
    output = Math.imul(output ^ (output >>> 15), output | 1);
    output ^= output + Math.imul(output ^ (output >>> 7), output | 61);
    return ((output ^ (output >>> 14)) >>> 0) / 4_294_967_296;
  }

  /**
   * Minimum separation of bounded segments in one metre coordinate frame. The
   * closest-pair owner supplies both this scalar and the contact-normal
   * witnesses. Its collapsed-segment, finite-arithmetic and binary64 precision
   * contract applies here too. Inputs are unchanged.
   */
  export function segmentSegmentDistance(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
    d: IAutoMovieVector3,
  ): number {
    return AutoMovieEngineMath.closestPointsBetweenSegments(a, b, c, d)
      .distance;
  }

  /**
   * Return squared separation in square metres.
   *
   * Supply finite endpoints in one coordinate frame. Coincident endpoints
   * give a point. The parameter solve has the arithmetic limits documented by
   * {@link closestPointsBetweenSegments}.
   *
   * Keep reconstructed witness coordinates and their differences finite.
   * Binary64 squaring can underflow or overflow to Infinity. Compare against
   * a squared radius only if it is nonnegative and rounding cannot change the
   * decision. Use {@link segmentSegmentDistance} for a comparison in metres.
   *
   * @param a The first segment's start, metres.
   * @param b Its end, metres.
   * @param c The second segment's start, metres in the same frame.
   * @param d Its end, metres.
   * @throws {Error} If a coordinate difference overflows or the scaled squared
   * length of a nonzero segment rounds to zero.
   * @see {@link https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/narrowphase/detail/primitive_shape_algorithm/capsule_capsule-inl.h#L79 | FCL closestPtSegmentSegment} for the squared witness norm (BSD-3-Clause).
   */
  export function segmentSegmentDistanceSquared(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
    d: IAutoMovieVector3,
  ): number {
    return closestSegmentDistanceSquared(a, b, c, d);
  }

  /**
   * Prepare a strict separation test for two closed segments.
   *
   * Supply finite endpoints in one metre coordinate frame. The closest-pair
   * solve and failure contract are those of {@link segmentSegmentDistance}.
   * Ordinary gaps clear of the rounding boundary use squared separation.
   * Boundary and extreme cases retain the metre-norm comparison.
   *
   * @param radius The exclusive separation limit in metres.
   * @returns A predicate accepting both segments' endpoints in order.
   */
  export function prepareSegmentSegmentDistanceBelow(
    radius: number,
  ): (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
    d: IAutoMovieVector3,
  ) => boolean {
    return closestSegmentDistanceSquared.prepareBelow(radius);
  }

  /**
   * Prepare a squared distance reader for one closed segment.
   *
   * Supply finite endpoints and query points in the same metre coordinate
   * frame. Preparation captures the endpoints' values. Coincident endpoints
   * give squared point-to-point distance.
   *
   * Keep reconstructed witness coordinates and their differences finite.
   * Binary64 squaring can underflow or overflow to Infinity. Compare against
   * a squared radius only if it is nonnegative and rounding cannot change the
   * decision. Use {@link preparePointSegmentDistance} for a comparison in metres.
   *
   * @param start The segment's start, metres.
   * @param end Its end.
   * @returns A reader returning square metres. The reader throws an Error if a
   * coordinate difference overflows or the scaled squared length of a
   * nonzero segment rounds to zero.
   * @see {@link https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/narrowphase/detail/primitive_shape_algorithm/capsule_capsule-inl.h#L79 | FCL closestPtSegmentSegment} for the clamped point projection (BSD-3-Clause).
   */
  export function preparePointSegmentDistanceSquared(
    start: IAutoMovieVector3,
    end: IAutoMovieVector3,
  ): (point: IAutoMovieVector3) => number {
    return pointSegmentParameter.preparePointSegmentSquaredLength(start, end);
  }

  /**
   * Minimize 1/2 sum(mass[i] * travel[i]^2) with 0 <= travel <= upper and every
   * supplied row. Masses are strictly positive. Each row has a grouping
   * identity used to add its group's worst unsatisfied condition per round. Row
   * order breaks equal-error ties deterministically. The all-zero start is the
   * exact unconstrained minimum, so an already-clear problem needs no native
   * solve.
   *
   * Inputs must be scaled by the caller into suitable numerical units.
   * Tolerance is a positive absolute row-value error in those units, not
   * anatomical slack. Maximum rounds is a positive integer work budget. An
   * unsatisfied restricted problem with no participating variable refuses
   * before numerical iteration. Native failure, an exhausted budget or a
   * residual that fails on already selected rows throws with native status,
   * residual and round count. This owner admits displacement before any
   * geometry consumer can apply it; no relaxed bound or objective is
   * substituted.
   */
  export function solveBoundedDisplacement(
    input: IAutoMovieSolveBoundedDisplacement.IInput,
  ): IAutoMovieSolveBoundedDisplacement.IResult {
    if (input.tolerance <= 0 || input.maximumRounds <= 0)
      throw new Error(
        "Displacement needs positive tolerance and integer round budget.",
      );
    if (
      input.upper.length !== input.mass.length ||
      input.mass.some((value: number): boolean => value <= 0)
    )
      throw new Error(
        "Displacement needs positive masses and matching upper bounds.",
      );
    const bounds: ISolveBoundedDisplacementBound[] = Array.from(
      input.upper,
      (
        upper: number,
        i: number,
      ): {
        indices: number[];
        weights: number[];
        lower: number;
        upper: number;
      } => ({
        indices: [i],
        weights: [1],
        lower: 0,
        upper,
      }),
    );
    const problem: ISolveBoundedDisplacementProblem = {
      diagonal: input.mass,
      linear: input.mass.map((): number => 0),
      rows: [
        ...input.constraints.map(
          ({
            row,
          }: {
            row: IAutoMovieQuadraticRow;
            group: number;
          }): IAutoMovieQuadraticRow => row,
        ),
        ...bounds,
      ],
      initial: input.upper,
    };
    // Use the same admission as the full QP, including currently clear rows.
    AutoMovieEngineMath.admitQuadraticProgram(problem);
    const selected: number[] = [];
    const taken: boolean[] = input.constraints.map((): boolean => false);
    let travel: number[] = input.mass.map((): number => 0),
      status: number | null = null;
    for (let rounds: number = 0; ; rounds++) {
      let violation: number = 0;
      // Each group's worst row, by the group, and the groups in the order found.
      const worst: (ISolveBoundedDisplacementWorstEntry | undefined)[] = [];
      const groups: number[] = [];
      for (let i: number = 0; i < input.constraints.length; i++) {
        const { row, group }: { row: IAutoMovieQuadraticRow; group: number } =
          input.constraints[i];
        const value: number = row.indices.reduce(
          (sum: number, id: number, j: number): number =>
            sum + row.weights[j] * travel[id],
          0,
        );
        const error: number = Math.max(
          0,
          row.lower === null ? 0 : row.lower - value,
          row.upper === null ? 0 : value - row.upper,
        );
        violation = Math.max(violation, error);
        if (taken[i]! || error <= input.tolerance) continue;
        const previous: ISolveBoundedDisplacementPrevious | undefined =
          worst[group];
        if (previous === undefined) groups.push(group);
        if (previous === undefined || error > previous.error)
          worst[group] = { index: i, error };
      }
      if (violation <= input.tolerance)
        return { travel, violation, rounds, status };
      if (rounds === input.maximumRounds || groups.length === 0)
        throw new Error(
          `Bounded displacement did not converge: status ${status}, residual ${violation}, rounds ${rounds}.`,
        );
      for (const group of groups) {
        selected.push(worst[group]!.index);
        taken[worst[group]!.index] = true;
      }
      const rows: IAutoMovieQuadraticRow[] = selected.map(
        (i: number): IAutoMovieQuadraticRow => input.constraints[i].row,
      );
      // This restricted objective is diagonal with positive mass and zero linear
      // cost. A variable absent from every selected affine row has the exact
      // minimizer zero inside its [0, cap] interval. Eliminate that independent
      // block before numerical iteration: an interior-point barrier otherwise
      // leaves sqrt(energy error) travel near its zero optimum. Exact zero weights
      // do not couple variables; every nonzero weight, however small, does.
      const incident: boolean[] = input.mass.map((): boolean => false);
      for (const row of rows)
        for (let j: number = 0; j < row.indices.length; j++)
          if (row.weights[j] !== 0) incident[row.indices[j]] = true;
      const variables: number[] = input.mass
        .map((_: number, i: number): number => i)
        .filter((i: number): boolean => incident[i]);
      if (variables.length === 0)
        throw new Error("Bounded displacement has inconsistent constant rows.");
      const places: number[] = [];
      for (const [place, id] of variables.entries()) places[id] = place;
      const solved: {
        status: number;
        iterations: number;
        primalResidual: number;
        dualResidual: number;
        objective: number;
        dualObjective: number;
        primal: number[];
        dual: number[];
      } & { maximumViolation: number; stationarityResidual: number } =
        AutoMovieEngineMath.solveQuadraticProgram({
          diagonal: variables.map((id: number): number => input.mass[id]),
          linear: variables.map((): number => 0),
          rows: rows
            .map(
              (
                row: IAutoMovieQuadraticRow,
              ): {
                indices: number[];
                weights: number[];
                lower: number | null;
                upper: number | null;
              } => {
                const columns: ISolveBoundedDisplacementColumn[] = row.indices
                  .map(
                    (
                      id: number,
                      j: number,
                    ): { id: number; weight: number } => ({
                      id,
                      weight: row.weights[j],
                    }),
                  )
                  .filter(
                    ({ weight }: { id: number; weight: number }): boolean =>
                      weight !== 0,
                  );
                return {
                  ...row,
                  indices: columns.map(
                    ({ id }: { id: number; weight: number }): number =>
                      places[id],
                  ),
                  weights: columns.map(
                    ({ weight }: { id: number; weight: number }): number =>
                      weight,
                  ),
                };
              },
            )
            .concat(
              variables.map(
                (
                  id: number,
                  i: number,
                ): {
                  indices: number[];
                  weights: number[];
                  lower: number;
                  upper: number;
                } => ({ ...bounds[id], indices: [i] }),
              ),
            ),
        });
      status = solved.status;
      if (status !== 1)
        throw new Error(
          `Bounded displacement solve failed: status ${status}, residual ${solved.maximumViolation}, rounds ${rounds + 1}.`,
        );
      // Roundoff cannot spend more than the caller's cap or retreat into a support.
      // Recheck all original rows on these exact returned values next iteration.
      travel = input.mass.map((): number => 0);
      for (let i: number = 0; i < variables.length; i++) {
        const id: number = variables[i];
        travel[id] = Math.max(0, Math.min(input.upper[id], solved.primal[i]));
      }
    }
  }

  /**
   * The point of a disc nearest a preferred point that satisfies a set of
   * half-planes in the plane, or, when no point satisfies them all, the point
   * of the disc that violates the worst of them least: the two- and
   * three-dimensional linear programs of optimal reciprocal collision avoidance
   * (van den Berg, Guy, Lin and Manocha 2011, Reciprocal n-body collision
   * avoidance, Robotics Research, Springer Tracts in Advanced Robotics 70,
   * sections 5.2 and 5.3).
   *
   * A half-plane is a directed line, a point and a unit direction; a point `v`
   * lies inside it when `det(direction, point - v) <= 0`, on the direction's
   * left. The program is solved incrementally, the half-planes added in their
   * given order (Seidel's randomised incremental algorithm in its deterministic
   * order, which keeps the result reproducible): while the current optimum
   * satisfies the next half-plane it stays; otherwise the new optimum lies on
   * that half-plane's line and is found by a one-dimensional program along it
   * against the earlier half-planes and the disc. When that fails, the
   * three-dimensional program takes the point of the disc whose greatest signed
   * distance into the violated half-planes is least, by the same incremental
   * method on the projected half-planes of the planes that bound it.
   *
   * The first `hard` half-planes stay hard in that fallback: the paper's
   * obstacle half-planes, which the projected programs carry unchanged while
   * only the later ones are relaxed. When the hard half-planes leave no point
   * of the disc between them, every half-plane is relaxed alike.
   *
   * @param lines The half-planes, in order.
   * @param radius The disc's radius about the origin, positive.
   * @param preferred The preferred point.
   * @param hard How many leading half-planes the fallback keeps, from 0 (the
   *   default) to their count.
   * @returns The point found, and whether every half-plane holds at it.
   * @throws {Error} When the radius is not positive, `hard` is not a whole
   *   count within the half-planes, or a direction is not a unit vector: a
   *   caller's defect.
   */
  export function solveHalfPlaneProgram(
    lines: readonly IAutoMovieSolveHalfPlaneProgram.ILine[],
    radius: number,
    preferred: IAutoMovieSolveHalfPlaneProgram.IPoint,
    hard: number = 0,
  ): IAutoMovieSolveHalfPlaneProgram.IResult {
    if (radius <= 0)
      throw new Error(
        `solveAutoMovieHalfPlaneProgram: the radius ${radius} is not positive`,
      );
    if (hard < 0 || hard > lines.length)
      throw new Error(
        `solveAutoMovieHalfPlaneProgram: hard ${hard} is not a count within the ${lines.length} half-planes`,
      );
    // Every half-plane is admitted before any is used: its four values read
    // once each in order, with no record a half-plane.
    for (let i: number = 0; i < lines.length; ++i) {
      const line: IHalfPlane = lines[i]!;

      // The squared length decides a direction plainly inside or outside the
      // unit band (its square lies within 1 - 2e-6 + 1e-12 to 1 + 2e-6 + 1e-12),
      // with room to spare for the rounding of either form; only a square near
      // the band's edge takes the length itself.
      const dx: number = line.direction.x;
      const dy: number = line.direction.y;
      const square: number = dx * dx + dy * dy;
      if (Math.abs(square - 1) < UNIT_INSIDE) continue;
      if (
        Math.abs(square - 1) > UNIT_OUTSIDE ||
        Math.abs(Math.hypot(dx, dy) - 1) > 1e-6
      )
        throw new Error(
          `solveAutoMovieHalfPlaneProgram: half-plane ${i}'s direction is not a unit vector`,
        );
    }
    const planar: ISolveHalfPlaneProgramPlanar = solveHalfPlanePlane(
      lines,
      radius,
      preferred,
      false,
    );
    if (planar.failed >= lines.length)
      return { point: planar.point, feasible: true };
    return {
      point: relaxHalfPlanes(
        lines,
        planar.failed,
        radius,
        planar.point,
        planar.failed < hard ? 0 : hard,
      ),
      feasible: false,
    };
  }

  /**
   * Engine-owned homogeneous predictor-corrector for diagonal convex QPs with
   * equality/nonnegative cones, following Goulart and Chen (2024), sections
   * 2-3. Every solve is cold. It has no clock, random source, runtime module,
   * process or external numerical service. The supplied workspace holds its
   * iterate and results copy out before the synchronous borrow ends.
   *
   * Full termination retains 1e-9 primal/dual feasibility and
   * absolute-or-relative gap. Certificate, reduced-accuracy, iteration and
   * progress criteria retain Clarabel 0.11.1 meanings; reduced accuracy is
   * status 4, never status 1. Finite arithmetic can refuse ill-conditioned
   * inputs. Caller-specific physical acceptance and subsequent transformations
   * remain independent obligations.
   *
   * @param data The equilibrated conic program.
   * @param workspace Storage for one primal, slack and dual iterate.
   * @param originalCount The number of unexpanded constraint rows.
   * @param factor Numeric factorization for the program's changing cone diagonal.
   * @param initialSolve Optional factor for the same program with a zero
   * diagonal on equality rows and one on nonnegative rows. Null records a
   * failed factorization.
   * @returns The termination status, certificates, and resulting iterate.
   *
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/solver.rs}
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/variables.rs}
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/info.rs}
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/settings.rs}
   */
  export function solveQuadraticInterior(
    data: QuadraticData,
    workspace: Float64Array,
    originalCount: number,
    factor = AutoMovieEngineMath.createQuadraticFactor(data),
    initialSolve?: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]>,
  ): IAutoMovieSolveQuadraticKernel.IResult {
    const state: IAutoMovieQuadraticState = {
      x: workspace.subarray(0, data.n),
      s: workspace.subarray(data.n, data.n + data.m),
      z: workspace.subarray(data.n + data.m, data.n + 2 * data.m),
      tau: 1,
      kappa: 1,
    };
    const h: Float64Array = new Float64Array(data.m);
    const applied: Float64Array = new Float64Array(2);
    h.fill(1, data.equalities);
    const constantRhs: Float64Array = new Float64Array(data.n + data.m);
    for (let column: number = 0; column < data.n; column++)
      constantRhs[column] = -data.q[column]!;
    constantRhs.set(data.b, data.n);
    const initialize: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]> =
      initialSolve === undefined ? factor.update(h) : initialSolve;
    const initial: Float64Array | undefined = initialize?.(constantRhs);
    if (initial === undefined)
      return {
        status: 9,
        iterations: 0,
        primalResidual: NaN,
        dualResidual: NaN,
        objective: NaN,
        dualObjective: NaN,
        primal: new Array<number>(data.n).fill(NaN),
        dual: new Array<number>(originalCount).fill(NaN),
      };
    // The zero cone has a fixed zero diagonal. Its factor and the constant
    // Newton right-hand side are the same as at initialization.
    const equalitiesOnly: boolean = data.equalities === data.m;
    let iterationFactor: IQuadraticIterationFactor | undefined;
    let status: number = 0;
    state.x.set(initial.subarray(0, data.n));
    state.z.set(initial.subarray(data.n));
    for (let row: number = data.equalities; row < data.m; row++)
      state.s[row] = -state.z[row]!;
    shiftInterior(state.s, data.equalities);
    shiftInterior(state.z, data.equalities);
    let iterations: number = 0;
    // Clarabel.rs b6aa042, core/solver.rs keeps residuals, both step buffers
    // and the recovery iterate live for the solve. Public calls own their
    // own destinations, and no matrix, residual or direction crosses solves.
    const residuals: IQuadraticResiduals = createQuadraticResiduals(data);
    let step: IQuadraticStepWorkspace | undefined;
    let reading: IAutoMovieMeasureQuadraticState.IResult =
      measureQuadraticIterate(data, state, residuals);
    let previous: IAutoMovieQuadraticState | undefined;
    let prior: IQuadraticProgress | undefined;
    let restored: IQuadraticProgress | undefined;
    while (status === 0) {
      status = interiorConvergence(reading, false);
      if (status !== 0) break;
      if (
        prior !== undefined &&
        previous !== undefined &&
        iterations > 1 &&
        (reading.dualResidual > prior.dualResidual ||
          reading.primalResidual > prior.primalResidual) &&
        ((reading.ratio < 100 * Number.EPSILON &&
          (prior.gap < 1e-9 || prior.relativeGap < 1e-9)) ||
          (reading.ratio < 1 &&
            ((reading.dualResidual > 1e-7 &&
              reading.dualResidual > 100 * prior.dualResidual) ||
              (reading.primalResidual > 1e-7 &&
                reading.primalResidual > 100 * prior.primalResidual))))
      ) {
        state.x.set(previous.x);
        state.s.set(previous.s);
        state.z.set(previous.z);
        state.tau = previous.tau;
        state.kappa = previous.kappa;
        restored = prior;
        status = 10;
        break;
      }
      if (iterations === 200) {
        status = 7;
        break;
      }
      for (let row: number = data.equalities; row < data.m; row++)
        h[row] = state.s[row]! / state.z[row]!;
      iterations++;
      let solve: QuadraticFactorSolve | null = initialize;
      if (!equalitiesOnly) {
        if (factor instanceof QuadraticFactor) {
          iterationFactor ??= factor.prepareIteration();
          solve = iterationFactor.refactor(h) ? iterationFactor.solve : null;
        } else solve = factor.update(h);
      }
      const constant: Float64Array | undefined = equalitiesOnly
        ? initial
        : solve === null
          ? undefined
          : (iterationFactor?.solveConstant ?? solve)(constantRhs);
      if (solve === null || constant === undefined) {
        status = 9;
        break;
      }
      const mu: number =
        (reading.sz + state.tau * state.kappa) / (data.m - data.equalities + 1);
      const work: IQuadraticStepWorkspace =
        (step ??= createQuadraticStepWorkspace(data));
      let schur: IQuadraticStepSchur | undefined;
      const prepareSchur = (): IQuadraticStepSchur =>
        (schur ??= prepareQuadraticStepSchur(
          data,
          state,
          constant,
          data.edges?.length ? residuals.px : undefined,
          work,
        ));
      const affine: IAutoMovieQuadraticState | undefined =
        solveQuadraticStepWithSchur(
          data,
          state,
          reading,
          solve,
          constant,
          0,
          mu,
          1,
          prepareSchur,
          work,
        );
      if (affine === undefined) {
        status = 9;
        break;
      }
      const affineLength: number = interiorStepLength(
        state,
        affine,
        data.equalities,
      );
      const sigma: number = (1 - affineLength) ** 3;
      const combined: IAutoMovieQuadraticState | undefined =
        solveQuadraticStepWithSchur(
          data,
          state,
          reading,
          solve,
          constant,
          sigma,
          mu,
          iterations === 1 ? affineLength : 1,
          prepareSchur,
          work,
          affine,
        );
      if (combined === undefined) {
        status = 9;
        break;
      }
      const length: number =
        0.99 * interiorStepLength(state, combined, data.equalities);
      if (length <= 1e-4) {
        status = 10;
        break;
      }
      previous ??= createQuadraticDirection(data);
      previous.x.set(state.x);
      previous.s.set(state.s);
      previous.z.set(state.z);
      previous.tau = state.tau;
      previous.kappa = state.kappa;
      prior = reading;
      advanceInterior(state.x, combined.x, length, applied);
      advanceInterior(state.s, combined.s, length, applied);
      advanceInterior(state.z, combined.z, length, applied);
      applied[0] = state.tau;
      applied[1] = 0;
      AutoMovieEngineMath.addQuadraticProduct(applied, 0, length, combined.tau);
      state.tau = applied[0]! + applied[1]!;
      applied[0] = state.kappa;
      applied[1] = 0;
      AutoMovieEngineMath.addQuadraticProduct(
        applied,
        0,
        length,
        combined.kappa,
      );
      state.kappa = applied[0]! + applied[1]!;
      reading = measureQuadraticIterate(data, state, residuals);
    }
    const progress: IQuadraticProgress = restored ?? reading;
    if (status === 7 || status === 9 || status === 10)
      status = interiorConvergence(progress, true) || status;
    const infeasible: boolean =
      status === 2 || status === 3 || status === 5 || status === 6;
    const divisor: number = infeasible ? state.kappa : state.tau;
    const primal: number[] = Array.from(
      state.x,
      (value: number, column: number): number =>
        (value * data.d[column]!) / divisor,
    );
    const dualSums: Float64Array = new Float64Array(2 * originalCount);
    for (let row: number = 0; row < data.m; row++)
      AutoMovieEngineMath.addQuadraticProduct(
        dualSums,
        data.originalRows[row]!,
        (state.z[row]! * data.e[row]!) / divisor / data.c,
        data.signs[row]!,
      );
    const dual: number[] = Array.from(
      { length: originalCount },
      (_: unknown, at: number): number =>
        dualSums[2 * at]! + dualSums[2 * at + 1]!,
    );
    return {
      status,
      iterations,
      primal,
      dual,
      primalResidual: progress.primalResidual,
      dualResidual: progress.dualResidual,
      objective: infeasible ? NaN : progress.objective,
      dualObjective: infeasible ? NaN : progress.dualObjective,
    };
  }

  /**
   * Solve one admitted interval CSC problem entirely in engine-owned
   * TypeScript. The public adapter owns semantic admission and original-row
   * residual checks. This boundary owns equivalent conic expansion, reversible
   * equilibration and the cold homogeneous interior-point solve. The
   * compatibility initial vector remains ignored, with no retained factors or
   * preceding-call warm state.
   *
   * Status 1 is Solved, 2/3 are primal/dual infeasibility, 4 is AlmostSolved;
   * 5/6 are reduced-accuracy infeasibility, 7 is the iteration limit, 9 is
   * numerical refusal and 10 is insufficient progress. Only status 1 means full
   * convergence. Zero variables return negative API status with unavailable
   * diagnostics as NaN. Unsuccessful vectors must not be accepted as geometry.
   * Historical native transport and bytes remain in repository history, outside
   * shipped product paths.
   *
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/solver.rs} for the pinned historical core.
   */
  export function solveQuadraticKernel(
    input: IAutoMovieSolveQuadraticKernel.IInput,
  ): IAutoMovieSolveQuadraticKernel.IResult {
    if (input.diagonal.length === 0)
      return {
        status: -1,
        iterations: 0,
        primalResidual: NaN,
        dualResidual: NaN,
        objective: NaN,
        dualObjective: NaN,
        primal: [],
        dual: new Array<number>(input.lower.length).fill(NaN),
      };
    const data: IAutoMovieQuadraticConicProgram =
      AutoMovieEngineMath.equilibrateQuadraticProgram(
        AutoMovieEngineMath.createQuadraticConicProgram(input),
      );
    return AutoMovieEngineMath.solveQuadraticInterior(
      data,
      AutoMovieEngineMath.createQuadraticMemory(8 * (data.n + 2 * data.m)).heap
        .floats,
      input.lower.length,
    );
  }

  /**
   * Solve a nonempty positive-semidefinite diagonal quadratic program. Finite
   * coefficients and endpoints must have magnitude below 1e30, the numerical
   * infinity sentinel; larger finite values cannot be represented as such by
   * this backend. Diagonal entries are nonnegative, not necessarily positive.
   * Sparse arrays, duplicate indices and reversed bounds are refused.
   *
   * Status 1 is the full solved status. Other statuses and all residuals are
   * retained, including infeasibility and incomplete iteration. A caller must
   * choose an acceptance tolerance in its own units and check the original
   * geometry after subsequent transformations. This function does not turn a
   * solver status or objective decrease into a geometric validity certificate.
   */
  export function solveQuadraticProgram(
    input: IAutoMovieSolveQuadraticProgram.IInput,
  ): IAutoMovieSolveQuadraticProgram.IResult {
    const result: IAutoMovieSolveQuadraticKernel.IResult =
      AutoMovieEngineMath.solveQuadraticKernel(
        AutoMovieEngineMath.assembleQuadraticProgram(input),
      );
    return measureQuadraticProgramResult(input, result);
  }

  /**
   * Prepare a diagonal quadratic objective and finite equality rows for
   * repeated solves with different right-hand sides. Preparation owns a
   * snapshot of the coefficients, their Ruiz scales and the zero-cone KKT
   * factor. Each solve starts from the new right-hand side and reports the same
   * status, iterate and original-coordinate diagnostics as the one-shot solve.
   *
   * @param input The fixed objective and row coefficients. Both endpoints of
   *   each row must be the same finite value.
   * @returns A solver accepting one new finite value below the magnitude
   *   sentinel for each original row, in its original order.
   * @throws Error if the program is inadmissible, a row is an interval, or a
   *   right-hand side has the wrong length or an unrepresentable value.
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/data_updating.rs#L150-L162} for the fixed-coefficient right-hand side update.
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/cones/zerocone.rs} for the fixed zero-cone diagonal.
   */
  export function prepareEqualityQuadraticProgram(
    input: IAutoMovieSolveQuadraticProgram.IInput,
  ): (bounds: readonly number[]) => IAutoMovieSolveQuadraticProgram.IResult {
    const conic: IAutoMovieQuadraticConicProgram =
      AutoMovieEngineMath.createQuadraticConicProgram(
        AutoMovieEngineMath.assembleQuadraticProgram(input),
      );
    if (conic.equalities !== input.rows.length)
      throw new Error(
        "Prepared quadratic program requires finite equality rows.",
      );
    const original: IAutoMovieSolveQuadraticProgram.IInput = {
      diagonal: input.diagonal.slice(),
      linear: input.linear.slice(),
      rows: input.rows.map((row: IAutoMovieQuadraticRow) => ({
        ...row,
        indices: row.indices.slice(),
        weights: row.weights.slice(),
      })),
    };
    const rowScales: Float64Array[] = [];
    const scaled: QuadraticData = equilibrateQuadraticCoefficients(
      conic,
      rowScales,
    );
    const factor: IAutoMovieCreateQuadraticFactor.IResult =
      AutoMovieEngineMath.createQuadraticFactor(scaled);
    const initialize: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]> =
      factor.update(new Float64Array(scaled.m));
    return (
      bounds: readonly number[],
    ): IAutoMovieSolveQuadraticProgram.IResult => {
      if (bounds.length !== scaled.m)
        throw new Error("Quadratic vector dimensions must agree.");
      const endpoints: number[] = new Array<number>(scaled.m);
      const b: Float64Array = new Float64Array(scaled.m);
      let normb: number = 0;
      for (let row: number = 0; row < scaled.m; row++) {
        const value: number = bounds[row]!;
        if (!(Math.abs(value) < AutoMovieEngineQuadraticInfinity))
          throw new Error("Quadratic coefficients must be smaller than 1e30.");
        endpoints[row] = value;
        b[row] = value;
        normb = Math.max(normb, Math.abs(value));
      }
      // Keep every multiplication in the original Ruiz order.
      for (const pass of rowScales)
        for (let row: number = 0; row < b.length; row++) b[row] *= pass[row]!;
      const result: IAutoMovieSolveQuadraticKernel.IResult =
        AutoMovieEngineMath.solveQuadraticInterior(
          { ...scaled, b, normb },
          AutoMovieEngineMath.createQuadraticMemory(
            8 * (scaled.n + 2 * scaled.m),
          ).heap.floats,
          scaled.m,
          factor,
          initialize,
        );
      return measureQuadraticProgramResult(original, result, endpoints);
    };
  }

  /**
   * Compute an affine or combined homogeneous Newton direction using one
   * already factored sparse KKT and its constant RHS solution K^-1[-q;b]. The
   * scalar Schur complement retains x'Px/tau, so PSD/zero curvature needs no
   * epigraph or added objective ridge. Orthant centrality is s*z and H=s/z;
   * zero-cone rows have H=0 and a zero slack direction.
   *
   * Goulart and Chen (2024), sections 3.2-3.3, derive this condensed solve. The
   * combined RHS includes Mehrotra's affine product correction and uses the
   * first-iteration damping of the preceding Clarabel configuration. Twofold
   * sums retain cancellation in the scalar Schur equation and direction
   * reconstruction. Expanding P*(xi-ci)^2-P*ci^2 removes cancelling ci
   * squares.
   *
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/kktsystem.rs}
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/variables.rs}
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/cones/nonnegativecone.rs}
   * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/settings.rs}
   */
  export function solveQuadraticStep(
    data: QuadraticData,
    state: IAutoMovieQuadraticState,
    reading: IAutoMovieMeasureQuadraticState.IResult,
    solve: (rhs: Float64Array) => Float64Array | undefined,
    constant: Float64Array,
    sigma: number,
    mu: number,
    damping: number,
    affine?: IAutoMovieQuadraticState,
  ): IAutoMovieQuadraticState | undefined {
    const work: IQuadraticStepWorkspace = createQuadraticStepWorkspace(data);
    return solveQuadraticStepWithSchur(
      data,
      state,
      reading,
      solve,
      constant,
      sigma,
      mu,
      damping,
      (): IQuadraticStepSchur =>
        prepareQuadraticStepSchur(
          data,
          state,
          constant,
          data.edges?.length ? multiplyHessian(data, state.x) : undefined,
          work,
        ),
      work,
      affine,
    );
  }

  /**
   * Minimize the unchanged diagonal PSD objective on an independent working
   * space. Householder QR of sqrt(H)_Z avoids a Schur normal-equation factor.
   * Exact flat columns retain their coordinate when their linear term is zero;
   * otherwise a zero-curvature descent direction requires the caller's
   * complete-row blocker. Other numerical rank ambiguity refuses without
   * removing a constraint or adding objective curvature. The caller retains its
   * feasible native state and alone checks the original full KKT. Gill and Wong
   * (2014), sections 2-3: https://www.ccom.ucsd.edu/~peg/papers/genqp.pdf The
   * finite arithmetic and rank test establish no convergence guarantee. A
   * normal projection at the affine origin is a separate least-residual dual
   * candidate, even when a flat direction prevents a working-space minimum. It
   * is not a second-order-consistent LP basis or a subspace-optimum
   * certificate. Column-pivoted QR's A_P=Q*R convention is documented by LAPACK
   * DGEQP3: https://www.netlib.org/lapack/double/dgeqp3.f An unavailable normal
   * projection leaves a valid flat continuation available. Inputs are borrowed
   * after the refinement owner's complete QP validation; owned dense
   * coordinates have finite-memory limits, not full-row scalability.
   */
  export function solveQuadraticWorkingSetStep(
    diagonal: readonly number[],
    linear: readonly number[],
    rows: readonly IAutoMovieQuadraticRow[],
    bounds: readonly number[],
    free: readonly boolean[],
    preceding: readonly number[],
  ): IAutoMovieQuadraticWorkingSetStep {
    const basis: IAutoMovieQuadraticConstraintBasis =
      AutoMovieEngineMath.createQuadraticConstraintBasis(
        rows,
        bounds,
        free,
        diagonal.length,
      );
    const result: IAutoMovieQuadraticWorkingSetStep = {
      primal: null,
      origin: null,
      flatDirection: null,
      normalDual: null,
      dual: null,
      basis,
      refusal: basis.refusal,
    };
    function fail(reason: string): IAutoMovieQuadraticWorkingSetStep {
      return { ...result, refusal: reason };
    }
    if (basis.refusal !== null) return result;
    try {
      function dot(a: readonly number[], b: readonly number[]): number {
        let value: number = 0;
        for (let at: number = 0; at < a.length; at++) value += a[at]! * b[at]!;
        return value;
      }
      function projectDual(values: readonly number[]): number[] | null {
        try {
          const originalGradient: number[] = linear.map(
            (value: number, at: number): number =>
              value + diagonal[at]! * values[at]!,
          );
          // A_W' P D^-1 = Q R: R*c = -Q'g, y_W = P D^-1 c.
          // The unrepresented normal component remains for original KKT admission.
          const multipliers: number[] = basis.range.map(
            (column: number[]): number => -dot(column, originalGradient),
          );
          for (let row: number = basis.rank - 1; row >= 0; row--) {
            let value: number = multipliers[row]!;
            for (let column: number = row + 1; column < basis.rank; column++)
              value -= basis.triangular[row][column] * multipliers[column];
            multipliers[row] = value / basis.triangular[row][row];
          }
          const projected: number[] = new Array<number>(rows.length).fill(0);
          for (let at: number = 0; at < basis.rank; at++)
            projected[basis.order[at]] = multipliers[at] / basis.divisors[at];
          return projected;
        } catch (error: unknown) {
          if (error instanceof RangeError) return null;
          throw error;
        }
      }
      const origin: number[] = basis.particular.slice();
      const difference: number[] = preceding.map(
        (value: number, at: number): number => value - origin[at]!,
      );
      for (const column of basis.nullspace) {
        const coordinate: number = dot(column, difference);
        for (let at: number = 0; at < origin.length; at++)
          origin[at] += column[at]! * coordinate;
      }

      result.origin = origin;
      result.normalDual = projectDual(origin);
      const gradient: number[] = linear.map(
        (value: number, at: number): number =>
          value + diagonal[at]! * origin[at]!,
      );
      const indices: number[] = diagonal.map(
        (_: number, at: number): number => at,
      );
      const objectiveRows: IAutoMovieQuadraticRow[] = [],
        retained: number[] = [];
      const projectedFlatLinear: number[] = [];
      const objectiveTarget: number[] = diagonal.map(
        (value: number, at: number): number =>
          value === 0
            ? 0
            : Math.sqrt(value) * origin[at] + linear[at] / Math.sqrt(value),
      );
      const flatLinear: number[] = linear.map(
        (value: number, at: number): number => (diagonal[at] === 0 ? value : 0),
      );

      for (let at: number = 0; at < basis.nullspace.length; at++) {
        const column: number[] = basis.nullspace[at]!;
        const value: number = dot(column, gradient);

        const curved: boolean = column.some(
          (coefficient: number, i: number): boolean =>
            diagonal[i]! > 0 && coefficient !== 0,
        );
        if (!curved) {
          if (value !== 0) {
            result.flatDirection = column.map((coefficient: number): number =>
              value > 0 ? -coefficient : coefficient,
            );
            return result;
          }
          continue;
        }
        const weights: number[] = column.map(
          (coefficient: number, i: number): number =>
            Math.sqrt(diagonal[i]!) * coefficient,
        );
        if (
          weights.some(
            (coefficient: number, i: number): boolean =>
              coefficient === 0 && diagonal[i]! > 0 && column[i] !== 0,
          )
        )
          return fail("working-positive-curvature-underflow-or-overflow");
        objectiveRows.push({ indices, weights, lower: null, upper: null });
        retained.push(at);
        projectedFlatLinear.push(dot(column, flatLinear));
      }
      const curvature: IAutoMovieQuadraticConstraintBasis =
        AutoMovieEngineMath.createQuadraticConstraintBasis(
          objectiveRows,
          objectiveRows.map((): number => 0),
          objectiveRows.map((): boolean => false),
          diagonal.length,
        );
      if (curvature.refusal !== null)
        return fail("working-reduced-curvature: " + curvature.refusal);
      const count: number = curvature.rank,
        coordinates: number[] = new Array<number>(count).fill(0);
      // B P D^-1 = Q R. Curved terms use Q' times the original LS target,
      // avoiding a normal-equation RHS. Only genuine zero-H linear terms need
      // R' v = -D^-1 P' Z'q_flat. No objective term or curvature is invented.
      for (let row: number = 0; row < count; row++) {
        let value: number =
          -projectedFlatLinear[curvature.order[row]!]! /
          curvature.divisors[row]!;
        for (let column: number = 0; column < row; column++)
          value -= curvature.triangular[column]![row]! * coordinates[column]!;
        coordinates[row] = value / curvature.triangular[row][row];
      }
      for (let row: number = 0; row < count; row++)
        coordinates[row] -= dot(curvature.range[row]!, objectiveTarget);
      for (let row: number = count - 1; row >= 0; row--) {
        let value: number = coordinates[row]!;
        for (let column: number = row + 1; column < count; column++)
          value -= curvature.triangular[row]![column]! * coordinates[column]!;
        coordinates[row] = value / curvature.triangular[row][row];
      }
      const primal: number[] = origin.slice();
      for (let column: number = 0; column < count; column++) {
        const amount: number =
          coordinates[column]! / curvature.divisors[column]!;
        const vector: number[] =
          basis.nullspace[retained[curvature.order[column]!]!]!;
        for (let at: number = 0; at < primal.length; at++)
          primal[at] += amount * vector[at]!;
      }
      const dual: number[] | null = projectDual(primal);
      if (dual === null)
        return fail("working-objective-candidate-not-representable");
      result.primal = primal;
      result.dual = dual;
      return result;
    } catch (error: unknown) {
      return fail(
        "working-step-representation-refused: " +
          (error instanceof Error ? error.message : String(error)),
      );
    }
  }

  /**
   * Decode one sRGB `#RRGGBB` swatch into the linear color materials are typed
   * in.
   *
   * A hex swatch is display-encoded: its digits are what a monitor is asked to
   * emit, not the energy a shader integrates. Dividing them by 255 and calling
   * the result linear is a transcription, not a conversion, and it lands
   * roughly 2.3x too bright at midtones: `#808080` reads as linear `0.502` when
   * the swatch means linear `0.216`. That transcription is exactly how one
   * production ended up covering a single roof in two colors, because instanced
   * slots decode their palette while a material carrying the same digits did
   * not.
   *
   * The returned `hex` is re-encoded from the decoded triple rather than copied
   * from the argument, so the label a caller stores can never disagree with the
   * numbers beside it. The round trip is exact for all 256 channel values, and
   * a mixed-case argument comes back normalized.
   *
   * Alpha is `1`: a six-digit swatch is opaque by definition, and a slot where
   * opacity is irrelevant states that by overwriting `a` with `null`.
   */
  export function srgbHexToLinearColor(hex: string): IAutoMovieColor {
    const channels: RegExpExecArray | null = SRGB_HEX_SWATCH.exec(hex);
    if (channels === null)
      throw new Error(
        `sRGB color "${hex}" is not one opaque six-digit #RRGGBB swatch.`,
      );
    const decoded: Pick<IAutoMovieColor, "r" | "g" | "b"> = {
      r: srgbChannelToLinear(Number.parseInt(channels[1]!, 16) / 255),
      g: srgbChannelToLinear(Number.parseInt(channels[2]!, 16) / 255),
      b: srgbChannelToLinear(Number.parseInt(channels[3]!, 16) / 255),
    };
    return {
      ...decoded,
      a: 1,
      hex: AutoMovieEngineMath.linearColorToSrgbHex(decoded),
    };
  }

  /**
   * Intern finite XYZ tuples in first-occurrence order using nanometre
   * topology-grid identity. Invalid tuple cardinality and holes throw. Safe
   * rounded grid indexes keep their integer labels and signed-zero convention.
   * Larger coordinates use an axis-local exact-coordinate label: adjacent
   * binary64 values there are farther apart than one grid cell, so distinct
   * coordinates cannot weld.
   *
   * @param positions Flat XYZ triples in metres.
   * @returns Owned identity labels and one identity index per source vertex.
   */
  export function weldMeshVertices(
    positions: readonly number[],
  ): IAutoMovieWeldMeshVertices.IResult {
    if (positions.length % 3 !== 0)
      throw new Error("Mesh welding requires complete XYZ tuples.");
    const labels: string[] = [];
    const keys: string[] = [];
    const vertices: number[] = new Array<number>(positions.length / 3);
    for (let vertex: number = 0; vertex < vertices.length; vertex++) {
      const offset: number = vertex * 3;
      const x: string = axisLabel(positions[offset]!);
      const y: string = axisLabel(positions[offset + 1]!);
      const z: string = axisLabel(positions[offset + 2]!);
      keys.push(`${x},${y},${z}`);
    }
    for (const [vertex, first] of firstOccurrences(keys).entries())
      if (first === vertex) {
        vertices[vertex] = labels.length;
        labels.push(keys[vertex]);
      } else vertices[vertex] = vertices[first];
    return { labels, vertices };
  }

  /**
   * Convert degrees to radians.
   *
   * Port of three.js `MathUtils.degToRad` (MIT, `src/math/MathUtils.js`).
   *
   * @param degrees The angle in degrees.
   * @returns The angle in radians.
   */
  export function radians(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }

  /**
   * Convert radians to degrees.
   *
   * Port of three.js `MathUtils.radToDeg` (MIT, `src/math/MathUtils.js`).
   *
   * @param radians The angle in radians.
   * @returns The angle in degrees.
   */
  export function degrees(radians: number): number {
    return (radians * 180) / Math.PI;
  }

  /**
   * An angle in degrees wrapped to the half-open interval [-180, 180): the
   * signed shortest turn equivalent to it, so the difference of two headings
   * passed through it is the shortest arc between them.
   *
   * @param degrees A finite angle, degrees.
   * @returns The equivalent angle in [-180, 180).
   */
  export function wrapDegrees(degrees: number): number {
    return positiveModulo(degrees + 180, 360) - 180;
  }

  /**
   * An angle in degrees wrapped to the half-open interval (-180, 180], so a
   * half turn keeps the positive sense. Use {@link wrapDegrees} for [-180, 180).
   *
   * @param degrees The angle, degrees.
   * @returns The equivalent angle in (-180, 180].
   */
  export function shortestDegrees(degrees: number): number {
    const wrapped: number = degrees - 360 * Math.round(degrees / 360);
    return wrapped === -180 ? 180 : wrapped;
  }

  /**
   * Bound a scalar to a closed interval. Use {@link clampUnitInterval} for [0,
   * 1].
   *
   * @param value The scalar; NaN stays NaN.
   * @param low The interval's lower end.
   * @param high The interval's upper end, at least `low`.
   * @returns `low` below it, `high` above it, else `value`.
   */
  export function clamp(value: number, low: number, high: number): number {
    return Math.min(high, Math.max(low, value));
  }

  /**
   * Twice the signed area of a planar triangle, in ordinary binary64: positive
   * when `a`, `b`, `c` turn counterclockwise, zero when they are collinear to
   * rounding.
   *
   * @param a The first point, `[x, y]`.
   * @param b The second point, `[x, y]`.
   * @param c The third point, `[x, y]`.
   * @returns `(b - a) x (c - a)`.
   */
  export function orient2d(
    a: readonly number[],
    b: readonly number[],
    c: readonly number[],
  ): number {
    return (
      (b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!)
    );
  }

  /**
   * Whether a product's magnitude stays within binary64, tested before the
   * product is formed.
   *
   * @param x The first factor.
   * @param y The second factor.
   * @returns Whether `x y` does not overflow.
   */
  export function fitsBinary64Product(x: number, y: number): boolean {
    return y === 0 || Math.abs(x) <= Number.MAX_VALUE / Math.abs(y);
  }

  /**
   * The width of one segment of a knot sequence, its last segment wrapping to
   * the first knot of the next period.
   *
   * @param xs Strictly increasing knots, at least `n`.
   * @param n Number of knots used.
   * @param period Repeat length.
   * @param k The segment's index, below `n`.
   * @returns The distance from knot `k` to the next knot.
   */
  export function periodicWidth(
    xs: ArrayLike<number>,
    n: number,
    period: number,
    k: number,
  ): number {
    return k < n - 1 ? xs[k + 1]! - xs[k]! : xs[0]! + period - xs[n - 1]!;
  }

  /** The chord-to-arc ratio for a pinned elastica parameter. */
  export function pinnedElasticaChord(m: number): number {
    return AutoMovieEngineMathPinnedElastica.pinnedElasticaChord(m);
  }

  /** Prepare the pinned elastica parameter of chord-to-arc ratios. */
  export function preparePinnedElasticaParameter(): (ratio: number) => number {
    return AutoMovieEngineMathPinnedElastica.preparePinnedElasticaParameter();
  }

  /** Prepare the tangent angle at a ratio of the arc of a pinned elastica. */
  export function preparePinnedElasticaSlope(
    m: number,
  ): (ratio: number) => number {
    return AutoMovieEngineMathPinnedElastica.preparePinnedElasticaSlope(m);
  }

  /** The greatest curvature of a pinned elastica. */
  export function pinnedElasticaCurvature(m: number, length: number): number {
    return AutoMovieEngineMathPinnedElastica.pinnedElasticaCurvature(m, length);
  }

  /** Measure the iterate and write its unnormalized Hessian product. */
  function measureQuadraticIterate(
    data: QuadraticData,
    state: IAutoMovieQuadraticState,
    { gradient, constraints, rx, rz, px, dots, metrics }: IQuadraticResiduals,
  ): IAutoMovieMeasureQuadraticState.IResult {
    gradient.fill(0);
    constraints.fill(0);
    for (let row: number = 0; row < data.m; row++)
      constraints[2 * row] = state.s[row]!;
    for (let column: number = 0; column < data.n; column++) {
      const x: number = state.x[column]!;
      const end: number = data.columns[column + 1]!;
      for (let at: number = data.columns[column]!; at < end; at++) {
        const row: number = data.rows[at]!;
        const weight: number = data.values[at]!;
        AutoMovieEngineMath.addQuadraticProduct(
          gradient,
          column,
          -weight,
          state.z[row]!,
        );
        AutoMovieEngineMath.addQuadraticProduct(constraints, row, weight, x);
      }
    }
    roundQuadraticVector(gradient, rx);
    roundQuadraticVector(constraints, rz);
    multiplyHessian(data, state.x, px, gradient);
    dots.fill(0);
    for (let column: number = 0; column < data.n; column++) {
      AutoMovieEngineMath.addQuadraticProduct(
        dots,
        0,
        data.q[column]!,
        state.x[column]!,
      );
      AutoMovieEngineMath.addQuadraticProduct(
        dots,
        3,
        px[column]!,
        state.x[column]!,
      );
    }
    for (let row: number = 0; row < data.m; row++) {
      AutoMovieEngineMath.addQuadraticProduct(
        dots,
        1,
        data.b[row]!,
        state.z[row]!,
      );
      AutoMovieEngineMath.addQuadraticProduct(
        dots,
        2,
        state.s[row]!,
        state.z[row]!,
      );
    }
    const nx: number = scaledNorm(state.x, data.d, false);
    const nz: number = scaledNorm(state.z, data.e, false) / data.c;
    const ns: number = scaledNorm(state.s, data.e, true);
    const primalInfeasibility: number =
      scaledNorm(rx, data.d, true) / data.c / Math.max(1, nz);
    const dualInfeasibility: number = Math.max(
      scaledNorm(px, data.d, true) / Math.max(1, nx),
      scaledNorm(rz, data.e, true) / Math.max(1, nx + ns),
    );
    for (let column: number = 0; column < data.n; column++) {
      AutoMovieEngineMath.addQuadraticProduct(
        gradient,
        column,
        -data.p[column]!,
        state.x[column]!,
      );
      AutoMovieEngineMath.addQuadraticProduct(
        gradient,
        column,
        -data.q[column]!,
        state.tau,
      );
      rx[column] = gradient[2 * column]! + gradient[2 * column + 1]!;
    }
    for (let row: number = 0; row < data.m; row++) {
      AutoMovieEngineMath.addQuadraticProduct(
        constraints,
        row,
        -data.b[row]!,
        state.tau,
      );
      rz[row] = constraints[2 * row]! + constraints[2 * row + 1]!;
    }

    // Keep low parts through cancellation, not merely through each isolated dot product.
    metrics.fill(0);
    for (let part: number = 0; part < 2; part++) {
      const quadratic: number = dots[6 + part]! / state.tau / state.tau / 2;
      AutoMovieEngineMath.addQuadraticProduct(
        metrics,
        0,
        dots[part]! / state.tau,
        1,
      );
      AutoMovieEngineMath.addQuadraticProduct(metrics, 0, quadratic, 1);
      AutoMovieEngineMath.addQuadraticProduct(
        metrics,
        1,
        -dots[2 + part]! / state.tau,
        1,
      );
      AutoMovieEngineMath.addQuadraticProduct(metrics, 1, -quadratic, 1);
      AutoMovieEngineMath.addQuadraticProduct(metrics, 2, dots[part]!, 1);
      AutoMovieEngineMath.addQuadraticProduct(metrics, 2, dots[2 + part]!, 1);
      AutoMovieEngineMath.addQuadraticProduct(
        metrics,
        2,
        dots[6 + part]! / state.tau,
        1,
      );
    }
    AutoMovieEngineMath.addQuadraticProduct(metrics, 2, state.kappa, 1);
    for (let part: number = 0; part < 2; part++) {
      AutoMovieEngineMath.addQuadraticProduct(metrics, 3, metrics[part]!, 1);
      AutoMovieEngineMath.addQuadraticProduct(
        metrics,
        3,
        -metrics[2 + part]!,
        1,
      );
    }
    const objective: number = (metrics[0]! + metrics[1]!) / data.c;
    const dualObjective: number = (metrics[2]! + metrics[3]!) / data.c;
    const gap: number = Math.abs(metrics[6]! + metrics[7]!) / data.c;
    return {
      rx,
      rz,
      rt: metrics[4]! + metrics[5]!,
      qx: dots[0]! + dots[1]!,
      bz: dots[2]! + dots[3]!,
      sz: dots[4]! + dots[5]!,
      xpx: dots[6]! + dots[7]!,
      objective,
      dualObjective,
      primalResidual:
        scaledNorm(rz, data.e, true) /
        state.tau /
        Math.max(1, data.normb + (nx + ns) / state.tau),
      dualResidual:
        scaledNorm(rx, data.d, true) /
        state.tau /
        data.c /
        Math.max(1, data.normq + (nx + nz) / state.tau),
      primalInfeasibility,
      dualInfeasibility,
      gap,
      relativeGap:
        gap /
        Math.max(1, Math.min(Math.abs(objective), Math.abs(dualObjective))),
      ratio: state.kappa / state.tau,
    };
  }

  /** Solve the RHS and apply the current iterate's Schur complement. */
  function solveQuadraticStepWithSchur(
    data: QuadraticData,
    state: IAutoMovieQuadraticState,
    reading: IAutoMovieMeasureQuadraticState.IResult,
    solve: (rhs: Float64Array) => Float64Array | undefined,
    constant: Float64Array,
    sigma: number,
    mu: number,
    damping: number,
    prepareSchur: () => IQuadraticStepSchur,
    { rhs, offset, pair, sum, direction }: IQuadraticStepWorkspace,
    affine?: IAutoMovieQuadraticState,
  ): IAutoMovieQuadraticState | undefined {
    const contraction: number = 1 - sigma;
    for (let column: number = 0; column < data.n; column++)
      rhs[column] = contraction * reading.rx[column]!;
    for (let row: number = 0; row < data.m; row++) {
      if (row >= data.equalities) {
        if (affine === undefined) offset[row] = state.s[row]!;
        else {
          pair.fill(0);
          AutoMovieEngineMath.addQuadraticProduct(
            pair,
            0,
            state.s[row]!,
            state.z[row]!,
          );
          AutoMovieEngineMath.addQuadraticProduct(
            pair,
            0,
            damping * affine.s[row]!,
            affine.z[row]!,
          );
          AutoMovieEngineMath.addQuadraticProduct(pair, 0, -sigma, mu);
          offset[row] = (pair[0]! + pair[1]!) / state.z[row]!;
        }
      }
      pair[0] = offset[row]!;
      pair[1] = 0;
      AutoMovieEngineMath.addQuadraticProduct(
        pair,
        0,
        -contraction,
        reading.rz[row]!,
      );
      rhs[data.n + row] = pair[0]! + pair[1]!;
    }
    const variable: Float64Array | undefined = solve(rhs);
    if (variable === undefined) return undefined;
    pair.fill(0);
    AutoMovieEngineMath.addQuadraticProduct(pair, 0, state.tau, state.kappa);
    AutoMovieEngineMath.addQuadraticProduct(pair, 0, -sigma, mu);
    if (affine !== undefined)
      AutoMovieEngineMath.addQuadraticProduct(
        pair,
        0,
        damping * affine.tau,
        affine.kappa,
      );
    const rk: number = pair[0]! + pair[1]!;
    const { normalizedHessian, denominator } = prepareSchur();
    const numerator: Float64Array = sum;
    numerator.fill(0);
    AutoMovieEngineMath.addQuadraticProduct(
      numerator,
      0,
      contraction,
      reading.rt,
    );
    AutoMovieEngineMath.addQuadraticProduct(numerator, 0, -rk / state.tau, 1);
    for (let column: number = 0; column < data.n; column++) {
      AutoMovieEngineMath.addQuadraticProduct(
        numerator,
        0,
        data.q[column]!,
        variable[column]!,
      );
      AutoMovieEngineMath.addQuadraticProduct(
        numerator,
        0,
        2 * normalizedHessian[column]!,
        variable[column]!,
      );
    }
    for (let row: number = 0; row < data.m; row++)
      AutoMovieEngineMath.addQuadraticProduct(
        numerator,
        0,
        data.b[row]!,
        variable[data.n + row]!,
      );
    const tau: number = (numerator[0]! + numerator[1]!) / denominator;
    pair[0] = rk;
    pair[1] = 0;
    AutoMovieEngineMath.addQuadraticProduct(pair, 0, state.kappa, tau);
    const kappa: number = -(pair[0]! + pair[1]!) / state.tau;
    // All affine components have now been read into the combined RHS.
    const { x, z, s }: IAutoMovieQuadraticState = direction;
    for (let column: number = 0; column < data.n; column++) {
      pair[0] = variable[column]!;
      pair[1] = 0;
      AutoMovieEngineMath.addQuadraticProduct(pair, 0, tau, constant[column]!);
      x[column] = pair[0]! + pair[1]!;
    }
    for (let row: number = 0; row < data.m; row++) {
      pair[0] = variable[data.n + row]!;
      pair[1] = 0;
      AutoMovieEngineMath.addQuadraticProduct(
        pair,
        0,
        tau,
        constant[data.n + row]!,
      );
      z[row] = pair[0]! + pair[1]!;
      if (row >= data.equalities) {
        pair[0] = -offset[row]!;
        pair[1] = 0;
        AutoMovieEngineMath.addQuadraticProduct(
          pair,
          0,
          -state.s[row]! / state.z[row]!,
          z[row]!,
        );
        s[row] = pair[0]! + pair[1]!;
      }
    }

    direction.tau = tau;
    direction.kappa = kappa;
    return direction;
  }

  /** Maximum supported pinned elastica parameter, `1 - 2^-40`. */
  export const PINNED_ELASTICA_HIGHEST: number =
    AutoMovieEngineMathPinnedElastica.PINNED_ELASTICA_HIGHEST;

  /** Root-solving tolerance for `preparePinnedElasticaParameter`. */
  export const PINNED_ELASTICA_TOLERANCE: number =
    AutoMovieEngineMathPinnedElastica.PINNED_ELASTICA_TOLERANCE;

  /** Tetrahedralize 3D points by Delaunay insertion in their given order. */
  export function tetrahedralizeDelaunay(
    points: readonly IAutoMovieVector3[],
  ): IAutoMovieTetrahedralizedMesh {
    return AutoMovieEngineMathDelaunay.tetrahedralizeDelaunay(points);
  }

  /** Each point's mesh neighbours in ascending order. */
  export function delaunayNeighbours(
    mesh: IAutoMovieTetrahedralizedMesh,
    n: number,
  ): number[][] {
    return AutoMovieEngineMathDelaunay.delaunayNeighboursImplementation(
      mesh,
      n,
    );
  }

  /** Qhull's default joggle in machine epsilons of the largest coordinate. */
  export const DELAUNAY_JOGGLE: number = AutoMovieEngineMathDelaunay.JOGGLE;

  /** Seed domain for deterministic Delaunay joggle draws. */
  export const DELAUNAY_DOMAIN: number = AutoMovieEngineMathDelaunay.DOMAIN;

  /** A tetrahedron's signed volume times six. */
  export function delaunayVolume(
    points: readonly IAutoMovieVector3[],
    t: readonly [number, number, number, number],
  ): number {
    return AutoMovieEngineMathDelaunay.delaunayVolumeImplementation(points, t);
  }

  /** Order tetrahedron corners so its signed volume is positive. */
  export function orientDelaunayTetrahedron(
    points: readonly IAutoMovieVector3[],
    t: [number, number, number, number],
  ): [number, number, number, number] {
    return AutoMovieEngineMathDelaunay.orientDelaunayTetrahedronImplementation(
      points,
      t,
    );
  }

  /** Prepare whether a point lies strictly inside a tetrahedron's circumsphere. */
  export function prepareDelaunayCircumscribes(
    points: readonly IAutoMovieVector3[],
    t: readonly [number, number, number, number],
  ): (p: IAutoMovieVector3) => boolean {
    return AutoMovieEngineMathDelaunay.prepareDelaunayCircumscribesImplementation(
      points,
      t,
    );
  }

  /** Prepare the split of rotations into their swing and twist about an axis. */
  export function prepareDecomposeSwingTwist(
    axis: IAutoMovieVector3,
  ): (rotation: IAutoMovieQuaternion) => IAutoMovieSwingTwistResult {
    return prepareSplitSwingTwist(axis);
  }

  /**
   * Prepare only the twist of rotations about an axis, null when its projection
   * vanishes.
   */
  export function prepareSwingTwistComponent(
    axis: IAutoMovieVector3,
  ): (rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion | null {
    return prepareSwingTwistProjection(axis);
  }
  /**
   * Factor an unchanged square matrix for repeated right-hand sides using
   * partial-pivot Gaussian elimination. Inputs must be finite, square and
   * consistently scaled with representable intermediate arithmetic. A pivot no
   * greater than 1e-14 times the largest original entry returns null, the
   * existing dense solver's rejection rule rather than a rank certificate.
   *
   * The returned solver replays the same row swaps and elimination factors on
   * each copied right-hand side, then performs back substitution in descending
   * row order. The source matrix may change after preparation because the
   * factor owns its copied coefficients; prepare again to adopt changes.
   */
  export function prepareLinearSystem(
    rows: readonly (readonly number[])[],
  ): ((right: readonly number[]) => number[]) | null {
    return prepareDenseSolver(rows);
  }

  /**
   * Solve one square system without allocating retained factors or a solver
   * closure. The same scaled premises and strict pivot refusal apply. The
   * right-hand side participates in each original row update before descending
   * substitution. Pivot ties, rejection and subtraction order match repeated
   * preparation's common numerical owner.
   */
  export function solveLinearSystem(
    rows: readonly (readonly number[])[],
    right: readonly number[],
  ): number[] | null {
    return solveDenseSystem(rows, right);
  }

  /**
   * Prepare the bounds of a local box after carrying all eight corners through a
   * column-major affine matrix. Negative axis scales retain ordered bounds; the
   * matrix's final row is ignored, and NaN coordinates propagate into the
   * result.
   *
   * @param box Local box in the matrix's source frame.
   * @returns A reader of a new axis-aligned world box by the matrix's sixteen
   *   column-major entries, as stored by Matrix4.
   */
  export function prepareTransformedBoxBounds(
    box: IAutoMovieSubjectBox,
  ): (matrix: readonly number[]) => IAutoMovieSubjectBox {
    const corners: IAutoMovieVector3[] = [box.min.x, box.max.x].flatMap(
      (x: number): IAutoMovieVector3[] =>
        [box.min.y, box.max.y].flatMap((y: number): IAutoMovieVector3[] =>
          [box.min.z, box.max.z].map(
            (z: number): IAutoMovieVector3 => ({ x, y, z }),
          ),
        ),
    );
    return (matrix: readonly number[]): IAutoMovieSubjectBox => {
      const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
      const max: IAutoMovieVector3 = {
        x: -Infinity,
        y: -Infinity,
        z: -Infinity,
      };
      for (const { x, y, z } of corners) {
        const wx: number =
          matrix[0]! * x + matrix[4]! * y + matrix[8]! * z + matrix[12]!;
        const wy: number =
          matrix[1]! * x + matrix[5]! * y + matrix[9]! * z + matrix[13]!;
        const wz: number =
          matrix[2]! * x + matrix[6]! * y + matrix[10]! * z + matrix[14]!;
        min.x = Math.min(min.x, wx);
        min.y = Math.min(min.y, wy);
        min.z = Math.min(min.z, wz);
        max.x = Math.max(max.x, wx);
        max.y = Math.max(max.y, wy);
        max.z = Math.max(max.z, wz);
      }
      return { min, max };
    };
  }

  /**
   * Shortest-arc rotation from finite vector `a` to finite vector `b`, using
   * atan2 without a near-parallel identity deadzone. Both inputs are normalized
   * before computing sine and cosine. Degenerate zero or parallel inputs return
   * identity; exact antiparallel inputs take a deterministic perpendicular
   * half-turn. Callers needing named input refusal validate first.
   */
  export function rotationBetween(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    return shortestArcBetween(a, b);
  }

  /**
   * Normalize and own one source direction, then compute every requested
   * target's shortest arc through the same core as `rotationBetween`. The
   * caller supplies finite vectors; named input refusal belongs to
   * `aimRotation`. Changing the original source afterward does not alter this
   * snapshot. Zero, parallel and antiparallel inputs retain the direct identity
   * and perpendicular conventions. Setup and each query use constant work.
   */
  export function prepareRotationBetween(
    source: IAutoMovieVector3,
  ): (target: IAutoMovieVector3) => IAutoMovieQuaternion {
    return prepareShortestArcFrom(source);
  }

  /** The `known` of the `props` argument of `bracketedCrossing`. */
  export interface IBracketedCrossingPropsKnown {
    /** The reading `f(low)`, used instead of reading it again. */
    low: number;

    /** The reading `f(high)`, used instead of reading it again. */
    high: number;
  }

  /** The result of `bracketedCrossing`. */
  export interface IBracketedCrossingResult {
    /** The greatest argument read that is not past the threshold. */
    low: number;

    /** The least argument read that is past the threshold. */
    high: number;
  }

  /** The result of `bracketedMinimum`. */
  export interface IBracketedMinimumResult {
    /** The argument of the least value found. */
    at: number;

    /** The least value found, `f(at)`. */
    value: number;
  }

  /** The `props` argument of `bracketedCrossing`. */
  export interface IBracketedCrossingProps {
    /** The reading less its threshold, positive on one side. */
    f: (x: number) => number;

    /** Whether a reading of `f` lies past the threshold. */
    past: (value: number) => boolean;

    /** The bracket end that is not past the threshold. */
    low: number;

    /** The bracket end that is past the threshold. */
    high: number;

    /** The readings at both ends when the caller already has them. */
    known?: IBracketedCrossingPropsKnown;

    /** The final bracket width, in the argument's unit; positive. */
    tolerance: number;
  }
}

/*
 * A root search with the value its readings carried.
 */
interface IFoldedRootSearch<Carried> {
  search:
    | IAutoMovieRootSearchSuccess
    | IAutoMovieRootSearchEvaluation
    | IAutoMovieRootSearchLimit;
  carried: Carried;
}

/*
 * The Illinois search of `bracketedRootSearch`, each reading taking and giving
 * the value the search carries along.
 */
function foldRootSearch<Carried>(
  f: (
    x: number,
    carried: Carried,
  ) => readonly [value: number | null, carried: Carried],
  initial: Carried,
  low: number,
  high: number,
  tolerance: number,
  limit: number,
): IFoldedRootSearch<Carried> {
  if (tolerance <= 0)
    throw new Error("A bracketed root needs a positive tolerance");
  let a: number = low;
  let b: number = high;
  const [ra, first]: readonly [number | null, Carried] = f(a, initial);
  if (ra === null)
    return {
      search: { success: false, type: "evaluation", at: a },
      carried: first,
    };
  const [rb, second]: readonly [number | null, Carried] = f(b, first);
  if (rb === null)
    return {
      search: { success: false, type: "evaluation", at: b },
      carried: second,
    };
  let carried: Carried = second;
  let fa: number = ra;
  let fb: number = rb;
  if (fa === 0) return { search: { success: true, value: a }, carried };
  if (fb === 0) return { search: { success: true, value: b }, carried };
  if (fa > 0 === fb > 0)
    throw new Error("A bracketed root needs opposite signs at its ends");
  let x: number = b;
  let kept: -1 | 0 | 1 = 0;
  let probed: boolean = false;
  for (let k: number = 0; k < limit && Math.abs(b - a) > tolerance; k++) {
    const chord: number = (a * fb - b * fa) / (fb - fa);
    const lower: number = Math.min(a, b);
    const upper: number = Math.max(a, b);
    const inward: number = chord === lower
      ? lower + tolerance / 2
      : chord === upper
        ? upper - tolerance / 2
        : NaN;
    const nextX: number =
      lower < chord && chord < upper
        ? chord
        : !probed && lower < inward && inward < upper
          ? inward
          : lower / 2 + upper / 2;
    if (!(lower < nextX && nextX < upper)) break;
    probed ||= nextX === inward;
    x = nextX;
    const [fx, next]: readonly [number | null, Carried] = f(x, carried);
    carried = next;
    if (fx === null)
      return { search: { success: false, type: "evaluation", at: x }, carried };
    if (fx === 0) return { search: { success: true, value: x }, carried };
    if (fx > 0 === fb > 0) {
      b = x;
      fb = fx;
      if (kept === -1) fa /= 2;
      kept = -1;
    } else {
      a = x;
      fa = fx;
      if (kept === 1) fb /= 2;
      kept = 1;
    }
  }
  return {
    search:
      Math.abs(b - a) <= tolerance
        ? { success: true, value: x }
        : {
            success: false,
            type: "limit",
            at: x,
            low: Math.min(a, b),
            high: Math.max(a, b),
          },
    carried,
  };
}

/*
 * Require the agreed length and keep every coefficient below the sentinel.
 */
function admitQuadraticVector(values: readonly number[], length: number): void {
  if (values.length !== length)
    throw new Error("Quadratic vector dimensions must agree.");
  for (let at: number = 0; at < values.length; at++)
    admitQuadraticScalar(values[at]!);
}

/*
 * Return the original finite scalar only when its magnitude is strictly below
 * the numerical infinity sentinel.
 */
function admitQuadraticScalar(value: number): number {
  if (Math.abs(value) >= AutoMovieEngineQuadraticInfinity)
    throw new Error("Quadratic coefficients must be smaller than 1e30.");
  return value;
}

/*
 * Measure the returned iterate against the unscaled objective and rows. A
 * prepared equality solve supplies the live endpoints of those same rows.
 */
function measureQuadraticProgramResult(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  result: IAutoMovieSolveQuadraticKernel.IResult,
  endpoints?: readonly number[],
): IAutoMovieSolveQuadraticProgram.IResult {
  let maximumViolation: number = 0;
  const gradient: Float64Array = new Float64Array(2 * input.linear.length);
  for (let at: number = 0; at < input.linear.length; at++) {
    gradient[2 * at] = input.linear[at]!;
    AutoMovieEngineMath.addQuadraticProduct(
      gradient,
      at,
      input.diagonal[at]!,
      result.primal[at]!,
    );
  }
  const value: Float64Array = new Float64Array(2);
  const violations: Float64Array = new Float64Array(4);
  for (let i: number = 0; i < input.rows.length; i++) {
    const row: IAutoMovieQuadraticRow = input.rows[i]!;
    value.fill(0);
    for (let j: number = 0; j < row.indices.length; j++) {
      const id: number = row.indices[j]!;
      AutoMovieEngineMath.addQuadraticProduct(
        value,
        0,
        row.weights[j]!,
        result.primal[id]!,
      );
      AutoMovieEngineMath.addQuadraticProduct(
        gradient,
        id,
        row.weights[j]!,
        result.dual[i]!,
      );
    }
    violations.fill(0);
    const lower: number | null = endpoints?.[i] ?? row.lower;
    const upper: number | null = endpoints?.[i] ?? row.upper;
    if (lower !== null) {
      violations[0] = lower;
      AutoMovieEngineMath.addQuadraticProduct(violations, 0, -value[0]!, 1);
      AutoMovieEngineMath.addQuadraticProduct(violations, 0, -value[1]!, 1);
    }
    if (upper !== null) {
      violations[2] = -upper;
      AutoMovieEngineMath.addQuadraticProduct(violations, 1, value[0]!, 1);
      AutoMovieEngineMath.addQuadraticProduct(violations, 1, value[1]!, 1);
    }
    maximumViolation = Math.max(
      maximumViolation,
      violations[0]! + violations[1]!,
      violations[2]! + violations[3]!,
    );
  }
  let stationarityResidual: number = 0;
  for (let at: number = 0; at < input.linear.length; at++)
    stationarityResidual = Math.max(
      stationarityResidual,
      Math.abs(gradient[2 * at]! + gradient[2 * at + 1]!),
    );
  return { ...result, maximumViolation, stationarityResidual };
}

/*
 * One sum or difference of the potentials: an overflowed reduced cost would
 * leave its column re-entered forever, so the table is refused instead.
 */
function admitReducedCost(result: number): number {
  if (AutoMovieEngineMath.overflowsBinary64(result))
    throw new Error(
      "assignAutoMovieMinimumCost: the reduced costs overflow binary64",
    );
  return result;
}

/*
 * The golden section's smaller share, `(3 - sqrt 5) / 2`.
 */
const GOLDEN_SHARE: number = (3 - Math.sqrt(5)) / 2;

/*
 * The relative tolerance of an argument: the square root of the double
 * precision, below which a function's rounding hides its curvature (Brent
 * 1973).
 */
const MINIMUM_ARGUMENT_TOLERANCE: number = Math.sqrt(Number.EPSILON);

/*
 * One product or sum of the determinant, refused where it overflows binary64.
 */
function admitJacobianTerm(result: number): number {
  if (AutoMovieEngineMath.overflowsBinary64(result))
    throw new Error(
      "Mesh deformation must not overflow and must preserve local surface orientation.",
    );
  return result;
}

/*
 * For each text, the position of the first one equal to it.
 */
function firstOccurrences(texts: readonly string[]): number[] {
  const order: number[] = [...texts.keys()].sort(
    (a: number, b: number): number =>
      texts[a]! < texts[b]! ? -1 : texts[a]! > texts[b]! ? 1 : a - b,
  );
  const first: number[] = new Array<number>(texts.length);
  for (const [at, text] of order.entries())
    first[text] =
      at > 0 && texts[order[at - 1]!] === texts[text]
        ? first[order[at - 1]!]!
        : text;
  return first;
}

/*
 * Retain the first original point at each projected floor coordinate.
 */
function dedupeXZ(points: readonly IAutoMovieVector3[]): IAutoMovieVector3[] {
  return points.filter((p: IAutoMovieVector3, at: number): boolean => {
    let first: boolean = true;
    for (let before: number = 0; first && before < at; before++)
      first = points[before]!.x !== p.x || points[before]!.z !== p.z;
    return first;
  });
}

/*
 * Whether an earlier value of a list equals the one at a place.
 */
function repeats(
  values: readonly number[],
  value: number,
  place: number,
): boolean {
  let repeated: boolean = false;
  for (let before: number = 0; !repeated && before < place; before++)
    repeated = values[before] === value;
  return repeated;
}

/*
 * One edge of a hull, with its nearest point of a point.
 */
interface IPreparedHullEdge {
  start: IAutoMovieVector3;
  end: IAutoMovieVector3;
  closest: (point: Pick<IAutoMovieVector3, "x" | "z">) => IAutoMovieVector3;
}

interface ICreateQuadraticConicProgramMappingItem {
  original: number;
  sign: number;
  bound: number;
}

interface ICreateQuadraticConicProgramEntry {
  row: number;
  value: number;
}

/*
 * The numeric factors of one cone diagonal, with the matrix they factor.
 */
interface INumericFactor {
  /*
   * The entries of the matrix, its true diagonal included.
   */
  av: Float64Array;

  /*
   * The value of each stored factor entry.
   */
  lx: Float64Array;

  /*
   * The diagonal pivots.
   */
  pivots: Float64Array;

  /** Largest magnitude among the original Hessian diagonal entries. */
  maxPrimalDiagonal: number;
}

/** Reusable buffers for one synchronous KKT solve and its refinement. */
interface IQuadraticSolveWorkspace {
  permuted: Float64Array;
  error: Float64Array;
  sums: Float64Array;
  first: Float64Array;
  second: Float64Array;
}

/** Solve-local residuals and compensated accumulation slots. */
interface IQuadraticResiduals {
  gradient: Float64Array;
  constraints: Float64Array;
  rx: Float64Array;
  rz: Float64Array;
  px: Float64Array;
  dots: Float64Array;
  metrics: Float64Array;
}

function createQuadraticResiduals({ n, m }: QuadraticData): IQuadraticResiduals {
  return {
    gradient: new Float64Array(2 * n),
    constraints: new Float64Array(2 * m),
    rx: new Float64Array(n),
    rz: new Float64Array(m),
    px: new Float64Array(n),
    dots: new Float64Array(8),
    metrics: new Float64Array(8),
  };
}

/** Termination reads only scalar diagnostics when restoring the old iterate. */
type IQuadraticProgress = Omit<IAutoMovieMeasureQuadraticState.IResult, "rx" | "rz">;

/** Storage for one solve's affine and combined steps. */
interface IQuadraticStepWorkspace {
  rhs: Float64Array;
  offset: Float64Array;
  pair: Float64Array;
  sum: Float64Array;
  normalizedHessian: Float64Array;
  direction: IAutoMovieQuadraticState;
}

function createQuadraticStepWorkspace(data: QuadraticData): IQuadraticStepWorkspace {
  const { n, m } = data;
  return {
    rhs: new Float64Array(n + m),
    offset: new Float64Array(m),
    pair: new Float64Array(2),
    sum: new Float64Array(2),
    normalizedHessian: new Float64Array(n),
    direction: createQuadraticDirection(data),
  };
}

function createQuadraticDirection({ n, m }: QuadraticData): IAutoMovieQuadraticState {
  return {
    x: new Float64Array(n),
    s: new Float64Array(m),
    z: new Float64Array(m),
    tau: 0,
    kappa: 0,
  };
}

/** Produce the solution in the original coordinate order. */
type QuadraticFactorSolve = (rhs: Float64Array) => Float64Array | undefined;

/** One interior solve's rebuilt factor and two Newton destinations. */
interface IQuadraticIterationFactor {
  refactor(h: Float64Array): boolean;
  solveConstant: QuadraticFactorSolve;
  solve: QuadraticFactorSolve;
}

/** Bind numeric coefficients with snapshot and solve-local factor paths. */
class QuadraticFactor implements IAutoMovieCreateQuadraticFactor.IResult {
  public constructor(
    public nonzeros: number,
    public update: IAutoMovieCreateQuadraticFactor.IResult["update"],
    public readonly prepareIteration: () => IQuadraticIterationFactor,
  ) {}
}

interface ICreateQuadraticFactorEntryItem {
  row: number;
  value: number;
}

/*
 * Prepare whether a list holds the same elements in the same order.
 */
function prepareEqual<T>(
  expected: readonly T[],
): (actual: readonly T[]) => boolean {
  return (actual: readonly T[]): boolean => {
    let equal: boolean = expected.length === actual.length;
    for (let index: number = 0; equal && index < expected.length; index++)
      equal = expected[index] === actual[index];
    return equal;
  };
}

interface ICreateMeshPhysicalPartitionMatcherCaptureResult {
  indices: number[];
  vertices: number[];
  sources: (string | null)[];
  degenerate: number[];
}

interface ICreateMeshPhysicalPartitionMatcherExpected {
  indices: number[];
  vertices: number[];
  sources: (string | null)[];
  degenerate: number[];
}

interface ICreateMeshPhysicalPartitionMatcherActual {
  indices: number[];
  vertices: number[];
  sources: (string | null)[];
  degenerate: number[];
}

const DETERMINANT_PRODUCTS: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  [0, 4, 8, 1],
  [1, 5, 6, 1],
  [2, 3, 7, 1],
  [2, 4, 6, -1],
  [1, 3, 8, -1],
  [0, 5, 7, -1],
];

/*
 * A row of the working set of a quadratic correction.
 */
interface IWorkingRow {
  /*
   * The place of its group in the groups.
   */
  place: number;

  /*
   * The group whose endpoint it holds.
   */
  group: IAutoMovieQuadraticRefinementInterval;

  /*
   * The endpoint it holds.
   */
  bound: number;

  /*
   * The original row that owns the endpoint.
   */
  owner: number;

  /*
   * Whether its multiplier may have either sign.
   */
  free: boolean;
}

interface IDeterminantMatrix3ExactItem {
  integer: bigint;
  exponent: number;
}

/*
 * One centroid sum or centred difference, refused where it overflows.
 */
function admitCentroidTerm(result: number): number {
  if (AutoMovieEngineMath.overflowsBinary64(result))
    throw new Error("Rigid fitting overflowed its coordinate arithmetic.");
  return result;
}

/*
 * The centroid of the selected vertices of one cloud.
 */
function rigidCentroid(
  cloud: readonly number[],
  vertices: readonly number[],
): number[] {
  const centre: number[] = [0, 0, 0];
  for (const vertex of vertices)
    for (let k: number = 0; k < 3; k++)
      centre[k] = admitCentroidTerm(
        centre[k] +
          admitCentroidTerm(cloud[3 * vertex + k] / vertices.length),
      );
  return centre;
}

/*
 * The largest coordinate of the selected vertices about their centre.
 */
function rigidScale(
  cloud: readonly number[],
  vertices: readonly number[],
  centre: readonly number[],
): number {
  let scale: number = 0;
  for (const vertex of vertices)
    for (let k: number = 0; k < 3; k++)
      scale = Math.max(
        scale,
        Math.abs(admitCentroidTerm(cloud[3 * vertex + k] - centre[k])),
      );
  return scale;
}

/*
 * Round each twofold component only where the vector API needs one binary64
 * value.
 */
function roundQuadraticVector(values: Float64Array, into: Float64Array): void {
  for (let at: number = 0; at < into.length; at++)
    into[at] = values[2 * at]! + values[2 * at + 1]!;
}

/*
 * Scaled sum-of-squares keeps finite Euclidean norms away from overflow.
 */
function scaledNorm(
  values: Float64Array,
  scales: Float64Array,
  inverse: boolean,
): number {
  let largest: number = 0;
  let sum: number = 0;
  for (let at: number = 0; at < values.length; at++) {
    const value: number = Math.abs(
      inverse ? values[at]! / scales[at]! : values[at]! * scales[at]!,
    );
    if (value === 0) continue;
    if (value > largest) {
      sum = 1 + sum * (largest / value) ** 2;
      largest = value;
    } else sum += (value / largest) ** 2;
  }
  return largest * Math.sqrt(sum);
}

const HULL_SIDE_TOLERANCE: number = 1e-9;

/*
 * Vertices in a heap by their live graph degree, then their ordinal.
 */
interface IDegreeHeap {
  /*
   * The vertex at each heap position.
   */
  heap: number[];

  /*
   * The degree of each vertex.
   */
  degrees: Int32Array;

  /*
   * The heap position of each vertex.
   */
  positions: Int32Array;
}

/*
 * Compare live graph degrees, with an explicit stable ordinal tie.
 */
function precedesByDegree(degrees: Int32Array, a: number, b: number): boolean {
  return degrees[a]! < degrees[b]! || (degrees[a] === degrees[b] && a < b);
}

/*
 * Repair one key; construction only descends because parent heaps do not yet
 * exist.
 */
function repairDegreeHeap(
  { heap, degrees, positions }: IDegreeHeap,
  start: number,
  rise: boolean,
): void {
  let at: number = start;
  const id: number = heap[at]!;
  while (rise && at > 0) {
    const parent: number = (at - 1) >>> 1;
    if (!precedesByDegree(degrees, id, heap[parent]!)) break;
    heap[at] = heap[parent]!;
    positions[heap[at]!] = at;
    at = parent;
  }
  while (2 * at + 1 < heap.length) {
    let child: number = 2 * at + 1;
    if (
      child + 1 < heap.length &&
      precedesByDegree(degrees, heap[child + 1]!, heap[child]!)
    )
      child++;
    if (!precedesByDegree(degrees, heap[child]!, id)) break;
    heap[at] = heap[child]!;
    positions[heap[at]!] = at;
    at = child;
  }
  heap[at] = id;
  positions[id] = at;
}

function prepareHullSide(
  o: IAutoMovieVector3,
  a: IAutoMovieVector3,
): (b: IAutoMovieVector3) => number {
  const dx: number = a.x - o.x;
  const dz: number = a.z - o.z;
  return (b: IAutoMovieVector3): number =>
    dx * (b.z - o.z) - dz * (b.x - o.x);
}

/*
 * The normalised polynomial at `x` by Horner's rule, from the leading
 * coefficient down.
 */
function horner(
  coefficients: readonly number[],
  degree: number,
  x: number,
): number {
  let value: number = coefficients[degree]!;
  for (let i: number = degree - 1; i >= 0; i--)
    value = value * x + coefficients[i]!;
  return value;
}

/** Return distinct represented polynomial roots in ascending order. */
function distinctRoots(roots: number[]): number[] {
  roots.sort((a: number, b: number): number => a - b);
  return roots.filter(
    (root: number, index: number): boolean =>
      index === 0 || root !== roots[index - 1],
  );
}

/*
 * Own and normalize the completed basis quaternion in glTF component order.
 */
function normalizedRecord(
  x: number,
  y: number,
  z: number,
  w: number,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize({ x, y, z, w });
}

/*
 * Whether two sparse normals have the same indices and weights.
 */
function sameNormal(
  a: readonly (readonly number[])[],
  b: readonly (readonly number[])[],
): boolean {
  let same: boolean = a.length === b.length;
  for (let column: number = 0; same && column < a.length; column++)
    same =
      a[column]![0] === b[column]![0] && a[column]![1] === b[column]![1];
  return same;
}

/*
 * Exact interval metadata; original rows and caller arrays remain unchanged.
 */
function refinementIntervals(
  input: IAutoMovieSolveQuadraticProgram.IInput,
): IAutoMovieQuadraticRefinementInterval[] {
  const groups: IAutoMovieQuadraticRefinementInterval[] = [];
  const normals: number[][][] = input.rows.map(
    (row: IAutoMovieQuadraticRow): number[][] =>
      row.indices
        .map((id: number, column: number): number[] => [
          id,
          row.weights[column],
        ])
        .sort((a: number[], b: number[]): number => a[0] - b[0]),
  );
  // The group of each row: the one of the earliest row with its normal.
  const owned: IAutoMovieQuadraticRefinementInterval[] = [];
  for (const [at, pairs] of normals.entries()) {
    let first: number = 0;
    while (first < at && !sameNormal(normals[first]!, pairs)) first++;
    owned.push(
      first < at
        ? owned[first]!
        : {
            indices: pairs.map((pair: number[]): number => pair[0]),
            weights: pairs.map((pair: number[]): number => pair[1]),
            lower: null,
            upper: null,
            lowerOwner: -1,
            upperOwner: -1,
            originals: [],
          },
    );
  }
  for (let at: number = 0; at < input.rows.length; at++) {
    const row: IAutoMovieQuadraticRow = input.rows[at];
    const group: IAutoMovieQuadraticRefinementInterval = owned[at]!;
    if (group.originals.length === 0) groups.push(group);
    group.originals.push(at);
    if (
      row.lower !== null &&
      (group.lower === null || row.lower > group.lower)
    ) {
      group.lower = row.lower;
      group.lowerOwner = at;
    }
    if (
      row.upper !== null &&
      (group.upper === null || row.upper < group.upper)
    ) {
      group.upper = row.upper;
      group.upperOwner = at;
    }
    if (
      group.lower !== null &&
      group.upper !== null &&
      group.lower > group.upper
    )
      throw new Error(
        "Exact QP interval intersection is empty: " +
          JSON.stringify({
            originals: group.originals,
            lower: group.lower,
            upper: group.upper,
            input,
          }),
      );
  }
  return groups;
}

/*
 * Admission in original row units and the original signed-dual convention.
 */
function refinementResiduals(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  primal: readonly number[],
  dual: readonly number[],
): IResidualsResult {
  const gradient: number[] = refinementGradient(input, primal, dual);
  let maximumViolation: number = 0,
    complementarityResidual: number = 0;
  for (let at: number = 0; at < input.rows.length; at++) {
    const row: IAutoMovieQuadraticRow = input.rows[at],
      multiplier: number = dual[at];
    const value: number = row.indices.reduce(
      (sum: number, id: number, column: number): number =>
        sum + row.weights[column] * primal[id],
      0,
    );
    maximumViolation = Math.max(
      maximumViolation,
      row.lower === null ? 0 : row.lower - value,
      row.upper === null ? 0 : value - row.upper,
    );
    complementarityResidual = Math.max(
      complementarityResidual,
      refinementComplementarity(row, value, multiplier),
    );
  }
  let stationarityResidual: number = 0;
  for (const value of gradient)
    stationarityResidual = Math.max(stationarityResidual, Math.abs(value));
  return { maximumViolation, stationarityResidual, complementarityResidual };
}

/*
 * Original stationarity formula shared by admission and numerical correction.
 */
function refinementGradient(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  primal: readonly number[],
  dual: readonly number[],
): number[] {
  const gradient: number[] = input.linear.map(
    (value: number, column: number): number =>
      value + input.diagonal[column] * primal[column],
  );
  for (let at: number = 0; at < input.rows.length; at++) {
    const row: IAutoMovieQuadraticRow = input.rows[at];
    for (let corner: number = 0; corner < row.indices.length; corner++)
      gradient[row.indices[corner]] += dual[at] * row.weights[corner];
  }
  return gradient;
}

/*
 * Original endpoint/null-bound convention, also used to verify dual projection.
 */
function refinementComplementarity(
  row: IAutoMovieSolveQuadraticProgram.IInput["rows"][number],
  value: number,
  multiplier: number,
): number {
  if (row.lower !== null && row.lower === row.upper) return 0;
  const bound: number | null = multiplier >= 0 ? row.upper : row.lower;
  return bound === null
    ? Math.abs(multiplier)
    : Math.abs(multiplier * (value - bound));
}

interface IRefineQuadraticProgramFirst {
  maximumViolation: number;
  stationarityResidual: number;
  complementarityResidual: number;
}

interface IRefineQuadraticProgramAdmitsReading {
  maximumViolation: number;
  stationarityResidual: number;
  complementarityResidual: number;
}

interface IRefineQuadraticProgramReading {
  maximumViolation: number;
  stationarityResidual: number;
  complementarityResidual: number;
}

interface IRefineQuadraticProgramMeasured {
  maximumViolation: number;
  stationarityResidual: number;
  complementarityResidual: number;
}

interface IResidualsResult {
  maximumViolation: number;
  stationarityResidual: number;
  complementarityResidual: number;
}

interface IResolveMeshPhysicalVerticesCoordinates {
  labels: string[];
  vertices: number[];
}

interface ISolveBoundedDisplacementBound {
  indices: number[];
  weights: number[];
  lower: number;
  upper: number;
}

interface ISolveBoundedDisplacementProblem {
  diagonal: readonly number[];
  linear: number[];
  rows: IAutoMovieQuadraticRow[];
  initial: readonly number[];
}

interface ISolveBoundedDisplacementWorstEntry {
  index: number;
  error: number;
}

interface ISolveBoundedDisplacementPrevious {
  index: number;
  error: number;
}

interface ISolveBoundedDisplacementColumn {
  id: number;
  weight: number;
}

type IPlanarPoint = IAutoMovieSolveHalfPlaneProgram.IPoint;

type IHalfPlane = IAutoMovieSolveHalfPlaneProgram.ILine;

/*
 * Below this, two directions count as parallel and a determinant as zero.
 */
const PARALLEL_DETERMINANT: number = 1e-9;

/*
 * A squared direction length this close to 1 has its length inside the 1e-6
 * unit band: (1 - 1e-6)^2 = 1 - 2e-6 + 1e-12 bounds it, less a margin far above
 * rounding.
 */
const UNIT_INSIDE: number = 1.99e-6;

/*
 * A squared length this far from 1 has its length outside the band: (1 +
 * 1e-6)^2 = 1 + 2e-6 + 1e-12 bounds it, plus the same margin.
 */
const UNIT_OUTSIDE: number = 2.01e-6;

/*
 * The determinant of two plane vectors, `a.x b.y - a.y b.x`.
 */
function planarDeterminant(a: IPlanarPoint, b: IPlanarPoint): number {
  return a.x * b.y - a.y * b.x;
}

/*
 * The dot product of two plane vectors.
 */
function planarDot(a: IPlanarPoint, b: IPlanarPoint): number {
  return a.x * b.x + a.y * b.y;
}

/*
 * Prepare `a + s b`.
 */
function preparePointAlong(
  a: IPlanarPoint,
  b: IPlanarPoint,
): (s: number) => IPlanarPoint {
  return (s: number): IPlanarPoint => ({
    x: a.x + s * b.x,
    y: a.y + s * b.y,
  });
}

/*
 * The one-dimensional program on line `index`: the point of that line, within
 * the disc and inside the half-planes before it, nearest the preferred point
 * (or furthest along `direction` when `directional`); null when there is none.
 */
function solveHalfPlaneLine(
  lines: readonly IHalfPlane[],
  index: number,
  radius: number,
  preferred: IPlanarPoint,
  directional: boolean,
): IPlanarPoint | null {
  const line: IHalfPlane = lines[index]!;
  const dotProduct: number = planarDot(line.point, line.direction);
  const discriminant: number =
    dotProduct * dotProduct +
    radius * radius -
    planarDot(line.point, line.point);
  if (discriminant < 0) return null;
  const root: number = Math.sqrt(discriminant);
  let left: number = -dotProduct - root;
  let right: number = -dotProduct + root;
  for (let i: number = 0; i < index; ++i) {
    const other: IHalfPlane = lines[i]!;
    const denominator: number = planarDeterminant(
      line.direction,
      other.direction,
    );
    const numerator: number = planarDeterminant(other.direction, {
      x: line.point.x - other.point.x,
      y: line.point.y - other.point.y,
    });
    if (Math.abs(denominator) <= PARALLEL_DETERMINANT) {
      // Parallel lines: this one is wholly outside the other, or the other adds nothing.
      if (numerator < 0) return null;
      continue;
    }
    const t: number = numerator / denominator;
    if (denominator >= 0) right = Math.min(right, t);
    else left = Math.max(left, t);
    if (left > right) return null;
  }
  const along: (s: number) => IPlanarPoint = preparePointAlong(
    line.point,
    line.direction,
  );
  if (directional)
    return along(planarDot(preferred, line.direction) > 0 ? right : left);
  const t: number = planarDot(line.direction, {
    x: preferred.x - line.point.x,
    y: preferred.y - line.point.y,
  });
  return along(Math.min(right, Math.max(left, t)));
}

/*
 * The two-dimensional program: the point of the disc inside every half-plane
 * nearest the preferred point (or furthest along it when `directional`), and
 * the index of the half-plane it failed on, `lines.length` when none.
 */
function solveHalfPlanePlane(
  lines: readonly IHalfPlane[],
  radius: number,
  preferred: IPlanarPoint,
  directional: boolean,
): IProgram2Result {
  const length: number = Math.hypot(preferred.x, preferred.y);
  let point: IPlanarPoint = directional
    ? { x: preferred.x * radius, y: preferred.y * radius }
    : length > radius
      ? {
          x: (preferred.x / length) * radius,
          y: (preferred.y / length) * radius,
        }
      : { x: preferred.x, y: preferred.y };
  for (let i: number = 0; i < lines.length; ++i) {
    const line: IHalfPlane = lines[i]!;
    if (
      planarDeterminant(line.direction, {
        x: line.point.x - point.x,
        y: line.point.y - point.y,
      }) > 0
    ) {
      const next: IPlanarPoint | null = solveHalfPlaneLine(
        lines,
        i,
        radius,
        preferred,
        directional,
      );
      if (next === null) return { failed: i, point };
      point = next;
    }
  }
  return { failed: lines.length, point };
}

/*
 * The three-dimensional program from the half-plane the two-dimensional one
 * failed on: the point of the disc whose greatest signed distance into the
 * half-planes is least, each violated half-plane in turn bounding the earlier
 * ones by the bisector of the two. The first `hard` half-planes are carried
 * unchanged, as the paper carries its obstacles'.
 */
function relaxHalfPlanes(
  lines: readonly IHalfPlane[],
  begin: number,
  radius: number,
  start: IPlanarPoint,
  hard: number,
): IPlanarPoint {
  let point: IPlanarPoint = start;
  let distance: number = 0;
  for (let i: number = begin; i < lines.length; ++i) {
    const line: IHalfPlane = lines[i]!;
    if (
      planarDeterminant(line.direction, {
        x: line.point.x - point.x,
        y: line.point.y - point.y,
      }) <= distance
    )
      continue;
    const projected: IHalfPlane[] = lines.slice(0, hard);
    const along: (s: number) => IPlanarPoint = preparePointAlong(
      line.point,
      line.direction,
    );
    for (let j: number = hard; j < i; ++j) {
      const other: IHalfPlane = lines[j]!;
      const determinant: number = planarDeterminant(
        line.direction,
        other.direction,
      );
      let at: IPlanarPoint;
      if (Math.abs(determinant) <= PARALLEL_DETERMINANT) {
        // Parallel: opposite directions bound nothing new; the same direction is already implied.
        if (planarDot(line.direction, other.direction) > 0) continue;
        at = {
          x: 0.5 * (line.point.x + other.point.x),
          y: 0.5 * (line.point.y + other.point.y),
        };
      } else
        at = along(
          planarDeterminant(other.direction, {
            x: line.point.x - other.point.x,
            y: line.point.y - other.point.y,
          }) / determinant,
        );
      const dx: number = other.direction.x - line.direction.x;
      const dy: number = other.direction.y - line.direction.y;
      const norm: number = Math.hypot(dx, dy);
      if (norm <= PARALLEL_DETERMINANT) continue;
      projected.push({ point: at, direction: { x: dx / norm, y: dy / norm } });
    }
    const before: IPlanarPoint = point;
    const solved: IProgram3Solved = solveHalfPlanePlane(
      projected,
      radius,
      { x: -line.direction.y, y: line.direction.x },
      true,
    );
    // In principle the projected program cannot fail; a failure is rounding, and the point before it is kept.
    point = solved.failed < projected.length ? before : solved.point;
    distance = planarDeterminant(line.direction, {
      x: line.point.x - point.x,
      y: line.point.y - point.y,
    });
  }
  return point;
}

interface ISolveHalfPlaneProgramPlanar {
  failed: number;
  point: IPlanarPoint;
}

interface IProgram2Result {
  failed: number;
  point: IPlanarPoint;
}

interface IProgram3Solved {
  failed: number;
  point: IPlanarPoint;
}

/*
 * Preserve product error through the iterate addition before storing binary64
 * state.
 */
function advanceInterior(
  values: Float64Array,
  direction: Float64Array,
  length: number,
  pair: Float64Array,
): void {
  for (let at: number = 0; at < values.length; at++) {
    pair[0] = values[at]!;
    pair[1] = 0;
    AutoMovieEngineMath.addQuadraticProduct(pair, 0, length, direction[at]!);
    values[at] = pair[0]! + pair[1]!;
  }
}

/*
 * Shift each orthant block in two stages, preserving large-value positivity.
 */
function shiftInterior(values: Float64Array, start: number): void {
  if (start === values.length) return;
  let minimum: number = Infinity;
  let positive: number = 0;
  for (let at: number = start; at < values.length; at++) {
    minimum = Math.min(minimum, values[at]!);
    positive += Math.max(0, values[at]!);
  }
  const target: number = Math.max(
    1,
    (0.1 * positive) / (values.length - start),
  );
  if (minimum <= 0) {
    for (let at: number = start; at < values.length; at++)
      values[at] -= minimum;
    for (let at: number = start; at < values.length; at++) values[at] += target;
  } else if (minimum < target)
    for (let at: number = start; at < values.length; at++)
      values[at] += target - minimum;
}

/*
 * Largest unit-bounded step keeping both scalar and orthant pairs nonnegative.
 */
function interiorStepLength(
  state: IAutoMovieQuadraticState,
  step: IAutoMovieQuadraticState,
  equalities: number,
): number {
  let length: number = 1;
  if (step.tau < 0) length = Math.min(length, -state.tau / step.tau);
  if (step.kappa < 0) length = Math.min(length, -state.kappa / step.kappa);
  for (let row: number = equalities; row < state.z.length; row++) {
    if (step.z[row]! < 0)
      length = Math.min(length, -state.z[row]! / step.z[row]!);
    if (step.s[row]! < 0)
      length = Math.min(length, -state.s[row]! / step.s[row]!);
  }
  return length;
}

/*
 * Full and reduced thresholds keep feasible optima separate from certificates.
 */
function interiorConvergence(
  reading: IQuadraticProgress,
  reduced: boolean,
): number {
  const gap: number = reduced ? 5e-5 : 1e-9;
  const feas: number = reduced ? 1e-4 : 1e-9;
  if (
    reading.ratio <= 1 &&
    (reading.gap < gap || reading.relativeGap < gap) &&
    reading.primalResidual < feas &&
    reading.dualResidual < feas
  )
    return reduced ? 4 : 1;
  if (reading.ratio > (reduced ? 1e7 : 1e9)) {
    const absolute: number = reduced ? 5e-12 : 1e-8;
    const relative: number = reduced ? 5e-5 : 1e-8;
    if (
      reading.bz < -absolute &&
      reading.primalInfeasibility < -relative * reading.bz
    )
      return reduced ? 5 : 2;
    if (
      reading.qx < -absolute &&
      reading.dualInfeasibility < -relative * reading.qx
    )
      return reduced ? 6 : 3;
  }
  return 0;
}

/*
 * The exact `#RRGGBB` swatch form every authored palette string is written in.
 *
 * Three separate capture groups rather than one six-digit run, so a channel is
 * read as a channel instead of a number that happens to be twenty-four bits
 * wide: shifting a parsed integer would put the decode one bug away from the
 * transcription this whole module exists to remove.
 */
const SRGB_HEX_SWATCH: RegExp = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

/*
 * The sRGB electro-optical transfer function of IEC 61966-2-1.
 *
 * Written with the standard's own constants rather than three.js's pre-divided
 * approximations, so the repository's decode is answerable to the specification
 * instead of to a renderer's rounding. The two agree to every bit a 32-bit
 * instance color attribute can hold across all 256 channel values, which is why
 * adopting this one changes no frame the viewer already drew.
 */
function srgbChannelToLinear(component: number): number {
  return component <= 0.04045
    ? component / 12.92
    : Math.pow((component + 0.055) / 1.055, 2.4);
}

function axisLabel(coordinate: number): string {
  const rounded: number = Math.round(coordinate * AutoMovieEngineMeshWeldGrid);
  return Math.abs(rounded) <= Number.MAX_SAFE_INTEGER
    ? String(rounded || 0)
    : `=${coordinate}`;
}

/** Write P*x and optionally accumulate its negated edges into the residual. */
function multiplyHessian(
  data: QuadraticData,
  x: Float64Array,
  product: Float64Array = new Float64Array(x.length),
  gradient?: Float64Array,
): Float64Array {
  for (let column: number = 0; column < x.length; column++)
    product[column] = x[column]! * data.p[column]!;
  // The ordinary product starts with diagonals. The compensated residual
  // already holds -A'z and takes its diagonal terms after the edges.
  for (const { row, column, value } of data.edges ?? []) {
    const xColumn: number = x[column]!;
    const xRow: number = x[row]!;
    product[row] += value * xColumn;
    product[column] += value * xRow;
    if (gradient !== undefined) {
      AutoMovieEngineMath.addQuadraticProduct(gradient, row, -value, xColumn);
      AutoMovieEngineMath.addQuadraticProduct(gradient, column, -value, xRow);
    }
  }
  return product;
}

interface IQuadraticStepSchur {
  normalizedHessian: Float64Array;
  denominator: number;
}

/** Prepare the common terms of the affine and combined Newton directions. */
function prepareQuadraticStepSchur(
  data: QuadraticData,
  state: IAutoMovieQuadraticState,
  constant: Float64Array,
  px: Float64Array | undefined,
  { normalizedHessian, sum }: IQuadraticStepWorkspace,
): IQuadraticStepSchur {
  sum.fill(0);
  AutoMovieEngineMath.addQuadraticProduct(sum, 0, state.kappa / state.tau, 1);
  for (let column: number = 0; column < data.n; column++) {
    const xi: number = state.x[column]! / state.tau;
    const ci: number = constant[column]!;
    const pxi: number = px ? px[column]! / state.tau : data.p[column]! * xi;
    normalizedHessian[column] = pxi;
    AutoMovieEngineMath.addQuadraticProduct(sum, 0, -data.q[column]!, ci);
    AutoMovieEngineMath.addQuadraticProduct(sum, 0, pxi, xi);
    AutoMovieEngineMath.addQuadraticProduct(sum, 0, -2 * pxi, ci);
  }
  for (let row: number = 0; row < data.m; row++)
    AutoMovieEngineMath.addQuadraticProduct(
      sum,
      0,
      -data.b[row]!,
      constant[data.n + row]!,
    );
  return { normalizedHessian, denominator: sum[0]! + sum[1]! };
}
