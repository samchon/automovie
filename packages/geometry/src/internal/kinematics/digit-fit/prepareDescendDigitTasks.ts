import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

import { prepareDenseCholesky } from "../../dense-linear-algebra/prepareDenseCholesky";
import { prepareDenseSolver } from "../../dense-linear-algebra/prepareDenseSolver";
import { solveDenseSystem } from "../../dense-linear-algebra/solveDenseSystem";

import type { IDigitTaskDescentProps } from "./IDigitTaskDescentProps";
import type { IDigitTaskDescentResult } from "./IDigitTaskDescentResult";
import type { ILinearization } from "./ILinearization";
import { TAU } from "./TAU";
import { damped } from "./damped";
import { gram } from "./gram";
import { prepareJacobian } from "./prepareJacobian";
import { squared } from "./squared";
import { times } from "./times";

/**
 * Prepare the digit task-priority descent and retain the actual primary
 * linearization at its final accepted point. Every nonempty-variable stop
 * follows a Jacobian of that same point; empty variables have the exact
 * empty-column Jacobian. Rejected damping trials never replace its variables,
 * residual or Jacobian. The public descent returns only the variables, while
 * digit continuation uses this completed data for its original restart test.
 * The damped null complement follows Chiaverini (IEEE TRA 13(3), 1997).
 * Nielsen's damping update uses the acceptance bound and rejection growth
 * in Ceres 70d6efc7c7, internal/ceres/levenberg_marquardt_strategy.cc:157-170.
 * Parameter n: The count of the variables.
 * Parameter project: The variables' projection into their bounds.
 * Parameter step: The variables' resolution.
 * Returns: A reader of the start and the original pure fixed-dimension tasks and
 * tolerance: the final projected variables, their actual primary residual and
 * their current primary Jacobian.
 */
export function prepareDescendDigitTasks(
  n: number,
  project: IAutoMovieFitDigitDescent.IProps["project"],
  step: number,
): (props: IDigitTaskDescentProps) => IDigitTaskDescentResult {
  const completeJacobian: ReturnType<typeof prepareJacobian> = prepareJacobian(
    n,
    project,
    step,
  );
  let sharedBusy: boolean = false;
  const sharedActive: Uint8Array = new Uint8Array(n);
  const sharedStepInput: number[] = new Array<number>(n);
  const sharedCholeskyLower: Float64Array = new Float64Array(n * n);
  const sharedSecondaryCholeskyLower: Float64Array = new Float64Array(n * n);
  const sharedPrimaryGradient: Float64Array = new Float64Array(n);
  const sharedSecondaryGradient: Float64Array = new Float64Array(n);
  const sharedPlaces: number[] = new Array<number>(n);
  const sharedProbe: number[] = new Array<number>(n);
  return (props: IDigitTaskDescentProps): IDigitTaskDescentResult => {
    const ownShared: boolean = !sharedBusy;
    if (ownShared) sharedBusy = true;
    const active: Uint8Array = ownShared ? sharedActive : new Uint8Array(n);
    const stepInput: number[] = ownShared
      ? sharedStepInput
      : new Array<number>(n);
    const choleskyLower: Float64Array = ownShared
      ? sharedCholeskyLower
      : new Float64Array(n * n);
    const secondaryCholeskyLower: Float64Array = ownShared
      ? sharedSecondaryCholeskyLower
      : new Float64Array(n * n);
    const primaryGradient: Float64Array = ownShared
      ? sharedPrimaryGradient
      : new Float64Array(n);
    const secondaryGradient: Float64Array = ownShared
      ? sharedSecondaryGradient
      : new Float64Array(n);
    const places: number[] = ownShared ? sharedPlaces : new Array<number>(n);
    const probe: number[] = ownShared ? sharedProbe : new Array<number>(n);
    try {
      let x: number[] = [...project(props.start)];
      const opening: IAutoMovieFitDigitDescent.IReading = props.read(x);
      let r1: number[] = [...opening.primary];
      let r2: number[] = [...opening.secondary];
      if (n === 0)
      return {
        values: x,
        primary: r1,
        primaryJacobian: r1.map((): number[] => []),
      };
      if (
      r2.length === 0 &&
      props.skipFinalJacobian === true &&
      (props.admitted?.(x, opening) === true ||
        (props.maxIterations !== undefined && props.maxIterations <= 0))
    )
      return {
        values: x,
        primary: r1,
        primaryJacobian: [],
      };
      function together(at: readonly number[]): number[] {
        const reading: IAutoMovieFitDigitDescent.IReading = props.read(at);
        return [...reading.primary, ...reading.secondary];
      }
      function jacobian(
      at: readonly number[],
      reading: IAutoMovieFitDigitDescent.IReading,
    ): number[][] {
        return (
        reading.jacobian?.() ??
        props.jacobian?.(at) ??
        completeJacobian(together, at, reading.jacobianColumns?.(), [
          ...reading.primary, ...reading.secondary,
        ], props.projectCoordinate)
      );
      }
      let J: number[][] = jacobian(x, opening);
      let J1: number[][] = J.slice(0, r1.length);
      let J2: number[][] = J.slice(r1.length);
      if (
      (r2.length === 0 && props.admitted?.(x, opening) === true) ||
      (props.maxIterations !== undefined && props.maxIterations <= 0)
    )
      return { values: x, primary: r1, primaryJacobian: J1 };
      let maxDiag: number = -Infinity;
      for (let i: number = 0; i < n; ++i) {
        let s1: number = 0;
        for (let r: number = 0; r < J1.length; ++r) {
          const v: number = J1[r]![i]!;
          s1 += v * v;
        }
        let s2: number = 0;
        for (let r: number = 0; r < J2.length; ++r) {
          const v: number = J2[r]![i]!;
          s2 += v * v;
        }
        const diag: number = s1 + s2;
        if (diag > maxDiag) maxDiag = diag;
      }
      let mu: number = TAU * maxDiag;
      let nu: number = 2;

    // Quantities fixed by one accepted iterate, independent of damping retries;
    // null where the descent ends there.
      function linearized(): ILinearization | null {
      // The active set, by the gradient of the task being served: the
      // primary's while it is unmet, so a bound the secondary pushes against
      // never holds a joint the primary needs; the whole residual's once met.
        const met: number = props.tolerance(x, J1);

      // The tolerance is where the primary yields to the secondary. With no
      // secondary task there is nothing to yield to, so the primary is
      // normally descended to the variables' resolution: stopping at the first
      // iterate inside the tolerance left a lone point task up to that
      // tolerance short (1.05 mm on three unit links, where the same target
      // with a normal beside it was met within 0.5 mm).
        const primarySquared: number = squared(r1);
        const secondarySquared: number = squared(r2);
        if (
          J2.length === 0 &&
          props.stopAtTolerance === true &&
          Math.sqrt(primarySquared) <= met
        )
        return null;
        const served: boolean =
        J2.length !== 0 && Math.sqrt(primarySquared) <= met;
      // A strict task hierarchy solves the higher priority level first
      // (Escande, Mansard and Wieber 2014, section 1.3). Damping and the joint
      // projection can move a secondary step outside the primary null space.
      // In that mode, wait for the primary to pass its measured tolerance.
        const useSecondary: boolean =
        J2.length !== 0 && (served || props.secondaryAfterPrimary !== true);

      // Once the primary is admitted, strict secondary improvement is the
      // only accepted move. A zero squared secondary is its exact lower
      // bound, so every damped/backtracked trial would be rejected without
      // changing x.
        if (served && secondarySquared === 0) return null;
      // As in scipy.optimize._linprog_util._presolve (e29dcb65), remove
      // zero rows and columns from the linear solve only. A zero column
      // with diagonal damping takes a zero step, unless a secondary task
      // needs it. The full residual and Jacobian still govern admission.
        const primary: number[][] = [];
        active.fill(0);
        primaryGradient.fill(0);
        for (let r: number = 0; r < J1.length; ++r) {
          const row: number[] = J1[r]!;
          let present: boolean = false;
          for (let i: number = 0; i < n; ++i) {
            const slope: number = row[i]!;
            if (slope === 0) continue;
            present = true;
            active[i] = 1;
            primaryGradient[i] = primaryGradient[i]! + slope * r1[r]!;
          }
          if (present) primary.push(row);
        }
        const hasSecondaryGradient: boolean = useSecondary && served;
        if (useSecondary) {
          if (hasSecondaryGradient) secondaryGradient.fill(0);
          for (let r: number = 0; r < J2.length; ++r) {
            const row: number[] = J2[r]!;
            const residual: number = hasSecondaryGradient ? r2[r]! : 0;
            for (let i: number = 0; i < n; ++i) {
              const slope: number = row[i]!;
              if (slope === 0) continue;
              active[i] = 1;
              if (hasSecondaryGradient)
              secondaryGradient[i] = secondaryGradient[i]! + slope * residual;
            }
          }
        }
        const free: number[] = [];
        let probeSeeded: boolean = false;
        for (let i: number = 0; i < n; ++i) {
          if (active[i] === 0) continue;
          const gradient: number =
          primaryGradient[i]! +
          (hasSecondaryGradient ? secondaryGradient[i]! : 0);
          if (gradient === 0) {
            free.push(i);
            continue;
          }
          const value: number = x[i]! - Math.sign(gradient) * step;
          if (props.projectCoordinate !== undefined) {
            if (Math.abs(props.projectCoordinate(i, value) - x[i]!) >= step / 2)
            free.push(i);
            continue;
          }
          if (!probeSeeded) {
            for (let k: number = 0; k < n; ++k) probe[k] = x[k]!;
            probeSeeded = true;
          }
          probe[i] = value;
          const projectedValue: number = project(probe)[i]!;
          probe[i] = x[i]!;
          if (Math.abs(projectedValue - x[i]!) >= step / 2) free.push(i);
        }
        if (free.length === 0) return null;
        const freeCount: number = free.length;
        places.fill(-1);
        for (let place: number = 0; place < freeCount; ++place)
        places[free[place]!] = place;
        const right: number[] = new Array<number>(freeCount);
        for (let place: number = 0; place < freeCount; ++place)
        right[place] = -primaryGradient[free[place]!]!;
        let local: number[];
        let secondary: number[][];
        if (useSecondary) {
          local = new Array<number>(freeCount);
          for (let place: number = 0; place < freeCount; ++place)
          local[place] = place;
          secondary = new Array<number[]>(J2.length);
          for (let r: number = 0; r < J2.length; ++r) {
            const row: number[] = J2[r]!;
            const outRow: number[] = new Array<number>(freeCount);
            for (let place: number = 0; place < freeCount; ++place)
            outRow[place] = row[free[place]!]!;
            secondary[r] = outRow;
          }
        } else {
          local = [];
          secondary = [];
        }
        return {
          met,
          convergenceStep: props.convergenceStep?.(J1) ?? step,
          served,
          primarySquared,
          secondarySquared,
          free,
          local,
          places,
          gram: gram(primary, free),
          right,
          secondary,
        };
      }
      let linearization: ILinearization | null = linearized();
      let iterations: number = 0;
      const maxIterations: number = props.maxIterations ?? Infinity;
      while (linearization !== null && iterations < maxIterations) {
        ++iterations;
        const {
        met,
        served,
        primarySquared,
        secondarySquared,
        free,
        local,
        places,
        gram: G,
        right,
        secondary: J2f,
      }: ILinearization = linearization;

      // The primary's damped step and its damped null space.
      // G = J^T J is symmetric PSD; when mu > 0, G + mu*I is SPD so Cholesky
      // halves factorization work without copying damped rows.
        const choleskyPrimary: ((right: readonly number[]) => number[]) | null =
        mu > 0 ? prepareDenseCholesky(G, mu, choleskyLower) : null;
        const solvePrimary: ((right: readonly number[]) => number[]) | null =
        choleskyPrimary ?? prepareDenseSolver(damped(G, mu));
        if (solvePrimary === null) break;
        const h1: number[] = solvePrimary(right);
        let h: number[] = h1;
        if (J2f.length !== 0) {
          const m: number = free.length;
          const j2Rows: number = J2f.length;
        // When A = G + mu*I is symmetric SPD (mu > 0, factored by Cholesky),
        // the damped null projector satisfies N = I - A^{-1} G = mu * A^{-1} = N^T.
        // Thus row k of M = J2f * N equals mu * (A^{-1} J2f[k]^T)^T and
        // N * z = mu * A^{-1} z, needing only (j2Rows + 1) solves instead of m
        // solves plus m x m matrix formation and multiplication.
          if (choleskyPrimary !== null && j2Rows + 1 < m) {
            const M: number[][] = new Array<number[]>(j2Rows);
            const b: number[] = new Array<number>(j2Rows);
            for (let k: number = 0; k < j2Rows; ++k) {
              const row: number[] = J2f[k]!;
              const solved: number[] = choleskyPrimary(row);
              for (let c: number = 0; c < m; ++c) solved[c] = mu * solved[c]!;
              M[k] = solved;
              let s: number = 0;
              for (let a: number = 0; a < m; ++a) s += row[a]! * h1[a]!;
              b[k] = r2[k]! + s;
            }
            const negGrad: number[] = times(M, local, b);
            for (let i: number = 0; i < negGrad.length; ++i)
            negGrad[i] = -negGrad[i]!;
            const secondaryGram: number[][] = gram(M, local);
            const solveSecondary:
            | ((right: readonly number[]) => number[])
            | null = prepareDenseCholesky(
              secondaryGram,
              mu,
              secondaryCholeskyLower,
            );
            const z: number[] | null =
            solveSecondary !== null
              ? solveSecondary(negGrad)
              : solveDenseSystem(damped(secondaryGram, mu), negGrad);
            if (z !== null) {
              const nz: number[] = choleskyPrimary(z);
              const combined: number[] = new Array<number>(m);
              for (let a: number = 0; a < m; ++a)
              combined[a] = h1[a]! + mu * nz[a]!;
              h = combined;
            }
          } else {
            const P: number[][] = new Array<number[]>(m);
            const colBuf: number[] = new Array<number>(m);
            for (let c: number = 0; c < m; ++c) {
              for (let r: number = 0; r < m; ++r) colBuf[r] = G[r]![c]!;
              P[c] = solvePrimary(colBuf);
            }
          // N = I - P, P's columns solved above.
            const N: number[][] = new Array<number[]>(m);
            for (let a: number = 0; a < m; ++a) {
              const rowN: number[] = new Array<number>(m);
              for (let c: number = 0; c < m; ++c)
              rowN[c] = (a === c ? 1 : 0) - P[c]![a]!;
              N[a] = rowN;
            }
            const M: number[][] = new Array<number[]>(j2Rows);
            const b: number[] = new Array<number>(j2Rows);
            for (let k: number = 0; k < j2Rows; ++k) {
              const row: number[] = J2f[k]!;
              const outM: number[] = new Array<number>(m);
              for (let c: number = 0; c < m; ++c) {
                let s: number = 0;
                for (let a: number = 0; a < m; ++a) s += row[a]! * N[a]![c]!;
                outM[c] = s;
              }
              M[k] = outM;
              let s: number = 0;
              for (let a: number = 0; a < m; ++a) s += row[a]! * h1[a]!;
              b[k] = r2[k]! + s;
            }
            const negGrad: number[] = times(M, local, b);
            for (let i: number = 0; i < negGrad.length; ++i)
            negGrad[i] = -negGrad[i]!;
            const secondaryGram: number[][] = gram(M, local);
            const solveSecondary:
            | ((right: readonly number[]) => number[])
            | null =
            mu > 0
              ? prepareDenseCholesky(secondaryGram, mu, choleskyLower)
              : null;
            const z: number[] | null =
            solveSecondary !== null
              ? solveSecondary(negGrad)
              : solveDenseSystem(damped(secondaryGram, mu), negGrad);
            if (z !== null) {
              const combined: number[] = new Array<number>(m);
              for (let a: number = 0; a < m; ++a) {
                const rowN: number[] = N[a]!;
                let s: number = 0;
                for (let c: number = 0; c < m; ++c) s += rowN[c]! * z[c]!;
                combined[a] = h1[a]! + s;
              }
              h = combined;
            }
          }
        }
        let maximum: number = 0;
        for (let i: number = 0; i < h.length; ++i) {
          const absV: number = Math.abs(h[i]!);
          if (absV > maximum) maximum = absV;
        }
        if (maximum <= linearization.convergenceStep) break;

      // Damped N is an approximate null complement. Once the primary is met,
      // its leakage can reject the full secondary step even when a shorter
      // step meets both tasks. Backtrack that same projected direction before
      // increasing damping, stopping at the original variable resolution.
        let scale: number = 1;
        let trial: number[] = x;
        let t1: number[] = r1;
        let t2: number[] = r2;
        let t1Squared: number = primarySquared;
        let tried: IAutoMovieFitDigitDescent.IReading = opening;
        let accepted: boolean = false;
        for (;;) {
          for (let i: number = 0; i < n; ++i) {
            const a: number = places[i]!;
            stepInput[i] = a < 0 ? x[i]! : x[i]! + scale * h[a]!;
          }
          const projected: readonly number[] = project(stepInput);
          trial = projected.slice();
          tried = props.read(trial);
          t1 = tried.primary.slice();
          t2 = tried.secondary.slice();
          t1Squared = squared(t1);
          accepted = !served
          ? t1Squared < primarySquared
          : Math.sqrt(t1Squared) <= met && squared(t2) < secondarySquared;
          if (accepted || !served || J2.length === 0 || maximum / 2 <= step)
          break;
          scale /= 2;
          maximum /= 2;
        }
        if (accepted) {
          x = trial;
          r1 = t1;
          r2 = t2;
          const doneByAdmitted: boolean =
          r2.length === 0 && props.admitted?.(x, tried) === true;
        // Ceres 70d6efc7c7, internal/ceres/trust_region_minimizer.cc:
        // stop when relative cost reduction is within functionTolerance.
          const doneByFunctionTolerance: boolean =
          !served &&
          r2.length === 0 &&
          props.functionTolerance !== undefined &&
          primarySquared - t1Squared <= props.functionTolerance * primarySquared;
          const done: boolean = doneByAdmitted || doneByFunctionTolerance;
          if (
          props.skipFinalJacobian === true &&
          (done || iterations >= maxIterations)
        )
          return { values: x, primary: r1, primaryJacobian: [] };
          J = jacobian(x, tried);
          J1 = J.slice(0, r1.length);
          J2 = J.slice(r1.length);
          if (done) break;
          mu /= 3;
          nu = 2;
          linearization = linearized();
        } else {
        // A rejection must raise the damping (Madsen, Nielsen and Tingleff's
        // mu > 0 update), or the next trial repeats this one forever. A damping
        // that underflowed to zero (a Gram diagonal below 2^-1065 at the start,
        // or log3(mu / 2^-1075) acceptances later, about 680 from a unit
        // damping) has no multiple above zero, so it restarts from the least
        // positive double, below any damping an ordinary descent reaches.
          mu = Math.max(mu * nu, Number.MIN_VALUE);
          nu *= 2;
        }
      }
      return { values: x, primary: r1, primaryJacobian: J1 };
    } finally {
      if (ownShared) sharedBusy = false;
    }
  };
}
