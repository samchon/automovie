import {
  type IAutoMovieErrorBase,
  type IAutoMovieResult,
  type IAutoMovieSimplexAtom,
  type IAutoMovieSimplexBudget,
  type IAutoMovieSimplexMinimum,
} from "@automovie/interface";

import type { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Minimize `½‖Σ λᵢaᵢ‖² + Σ λᵢbᵢ` over the simplex of atom weights.
 *
 * Pairwise Frank-Wolfe (Lacoste-Julien and Jaggi 2015, Algorithm 2) moves
 * mass from the costliest occupied atom to the cheapest, with exact line
 * search. The gap bounds objective error, not parameter error, and does not
 * certify dot-product rounding at a sub-ulp tolerance. A declined charge
 * stops before the corresponding work.
 *
 * @throws {Error} When dimensions, tolerance or budget are not positive, an
 *   atom is not sorted and sparse, or pricing turns inconsistent.
 */
export function minimizeSimplexQuadratic<ErrorT extends IAutoMovieErrorBase = IAutoMovieErrorBase>(
  width: number,
  atoms: readonly IAutoMovieSimplexAtom[],
  tolerance: number,
  budget: IAutoMovieSimplexBudget,
  charge?: ((work: number) => void) | AutoMovieGeometryMath.ISimplexCharge<ErrorT>,
): IAutoMovieResult<IAutoMovieSimplexMinimum, ErrorT, null> {
  admit(width, atoms.length, tolerance, budget);
  const chargeWork: AutoMovieGeometryMath.ISimplexCharge<ErrorT>["charge"] | undefined =
    typeof charge === "function"
      ? (amount: number): undefined => {
          charge(amount);
          return undefined;
        }
      : charge?.charge.bind(charge);
  let work: number = 0;
  function spend(
    amount: number,
  ): IAutoMovieResult.IFailure<null, ErrorT> | null {
    const charged: ReturnType<NonNullable<typeof chargeWork>> = chargeWork?.(
      amount,
    );
    if (charged?.success === false) return charged;
    work += amount;
    return null;
  }
  const counting = spend(atoms.length);
  if (counting !== null) return counting;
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
  const admitting = spend(admission - work);
  if (admitting !== null) return admitting;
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
  const initializing = spend(initialization);
  if (initializing !== null) return initializing;
  const atomCount: number = atoms.length;
  const weights: Float64Array = new Float64Array(atomCount);
  const aggregate: Float64Array = new Float64Array(width);
  const prices: Float64Array = new Float64Array(atomCount);
  weights[0] = 1;
  let iterations: number = 0;
  for (;;) {
    const pricing = spend(passWork);
    if (pricing !== null) return pricing;
    let mass: number = 0;
    for (let at: number = 0; at < atomCount; at++) mass += weights[at]!;
    if (mass <= 0)
      throw new Error("simplex-quadratic: nonrepresentable simplex mass");
    for (let at: number = 0; at < atomCount; at++) {
      const w: number = weights[at]!;
      if (w !== 0) weights[at] = w / mass;
    }
    aggregate.fill(0);
    let affine: number = 0;
    for (let at: number = 0; at < atomCount; at++) {
      const w: number = weights[at]!;
      if (w === 0) continue;
      const atom: IAutoMovieSimplexAtom = atoms[at]!;
      affine += w * atom.offset;
      const idx: readonly number[] = atom.indices;
      const val: readonly number[] = atom.values;
      const len: number = idx.length;
      for (let entry: number = 0; entry < len; entry++) {
        const axis: number = idx[entry]!;
        aggregate[axis] = aggregate[axis]! + w * val[entry]!;
      }
    }
    let entering: number = 0;
    let leaving: number = 0;
    for (let at: number = 0; at < atomCount; at++) {
      const atom: IAutoMovieSimplexAtom = atoms[at]!;
      const idx: readonly number[] = atom.indices;
      const val: readonly number[] = atom.values;
      const len: number = idx.length;
      let price: number = atom.offset;
      for (let entry: number = 0; entry < len; entry++) {
        price += val[entry]! * aggregate[idx[entry]!]!;
      }
      prices[at] = price;
      if (price < prices[entering]!) entering = at;
      if (
        weights[at]! > 0 &&
        (weights[leaving] === 0 || price > prices[leaving]!)
      )
        leaving = at;
    }
    let aggNorm2: number = 0;
    for (let axis: number = 0; axis < width; axis++) {
      const v: number = aggregate[axis]!;
      aggNorm2 += v * v;
    }
    const objective: number = 0.5 * aggNorm2 + affine;
    let weightSum: number = 0;
    for (let at: number = 0; at < atomCount; at++) weightSum += weights[at]!;
    const simplexResidual: number = Math.abs(weightSum - 1);
    const minPrice: number = prices[entering]!;
    const gapMassAllowance: number = simplexResidual * Math.abs(minPrice);
    let gap: number = gapMassAllowance;
    for (let at: number = 0; at < atomCount; at++) {
      const w: number = weights[at]!;
      if (w !== 0) gap += w * (prices[at]! - minPrice);
    }

    let termination: IAutoMovieSimplexMinimum["termination"] | null =
      gap <= tolerance &&
      simplexResidual <= 64 * Number.EPSILON * atomCount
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
        success: true,
        value: {
          weights: Array.from(weights),
          aggregate: Array.from(aggregate),
          objective,
          minimumPrice: minPrice,
          gap,
          gapMassAllowance,
          simplexResidual,
          converged: termination === "gap",
          termination,
          iterations,
          work,
        },
      };
    const transferring = spend(transferWork);
    if (transferring !== null) return transferring;
    const first: IAutoMovieSimplexAtom = atoms[entering]!;
    const second: IAutoMovieSimplexAtom = atoms[leaving]!;
    const firstIdx: readonly number[] = first.indices;
    const firstVal: readonly number[] = first.values;
    const secondIdx: readonly number[] = second.indices;
    const secondVal: readonly number[] = second.values;
    const firstLen: number = firstIdx.length;
    const secondLen: number = secondIdx.length;
    let norm2: number = 0;
    let overflowed: boolean = false;
    let a: number = 0;
    let b: number = 0;
    while (a < firstLen || b < secondLen) {
      const ai: number = a < firstLen ? firstIdx[a]! : Infinity;
      const bi: number = b < secondLen ? secondIdx[b]! : Infinity;
      const difference: number =
        ai === bi
          ? firstVal[a++]! - secondVal[b++]!
          : ai < bi
            ? firstVal[a++]!
            : -secondVal[b++]!;
      const d2: number = difference * difference;
      norm2 += d2;
      if (norm2 >= 1e200 || (difference !== 0 && d2 < 1e-200))
        overflowed = true;
    }
    let norm: number;
    if (!overflowed) {
      norm = Math.sqrt(norm2);
    } else {
      norm = 0;
      a = 0;
      b = 0;
      while (a < firstLen || b < secondLen) {
        const ai: number = a < firstLen ? firstIdx[a]! : Infinity;
        const bi: number = b < secondLen ? secondIdx[b]! : Infinity;
        const difference: number =
          ai === bi
            ? firstVal[a++]! - secondVal[b++]!
            : ai < bi
              ? firstVal[a++]!
              : -secondVal[b++]!;
        norm = hypotBinary64(norm, difference);
      }
    }
    const slope: number = prices[leaving]! - minPrice;
    const wLeaving: number = weights[leaving]!;
    const wEntering: number = weights[entering]!;
    const fraction: number =
      norm === 0 ? wLeaving : Math.min(wLeaving, slope / norm / norm);
    if (fraction <= 0 || wEntering + fraction === wEntering) {
      termination = "stalled";
      return {
        success: true,
        value: {
          weights: Array.from(weights),
          aggregate: Array.from(aggregate),
          objective,
          minimumPrice: minPrice,
          gap,
          gapMassAllowance,
          simplexResidual,
          converged: false,
          termination,
          iterations,
          work,
        },
      };
    }
    weights[entering] = wEntering + fraction;
    weights[leaving] = wLeaving - fraction;
    iterations++;
  }
}

/** Admit the dimensions and stopping rule before charging any work. */
function admit(
  width: number,
  count: number,
  tolerance: number,
  budget: IAutoMovieSimplexBudget,
): void {
  if (
    Number.isSafeInteger(width) && width > 0 && count > 0 && tolerance > 0 &&
    [budget.maxIterations, budget.maxEntries, budget.maxWork].every(
      (value) => Number.isSafeInteger(value) && value > 0,
    ) &&
    count <= budget.maxWork
  ) return;
  throw new Error(
    "simplex-quadratic: bounded dimensions and tolerance required",
  );
}
