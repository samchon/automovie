import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/*
 * Prepare a Jacobian, probing feasible differences only for missing columns.
 */
function prepareJacobian(
  n: number,
  project: IAutoMovieFitDigitDescent.IProps["project"],
  step: number,
): (
  f: (x: readonly number[]) => number[],
  x: readonly number[],
  analytic?: readonly (readonly number[] | undefined)[],
) => number[][] {
  return (
    f: (x: readonly number[]) => number[],
    x: readonly number[],
    analytic?: readonly (readonly number[] | undefined)[],
  ): number[][] => {
    function difference(i: number): number[] {
      const up: number[] = [...x];
      const down: number[] = [...x];
      up[i] = up[i]! + step;
      down[i] = down[i]! - step;
      const projectedUp: number[] = [...project(up)];
      const projectedDown: number[] = [...project(down)];

      // A separable bound can shorten just this coordinate's probe. Its
      // residual difference must use that actual feasible displacement;
      // dividing by 2*step would halve a derivative at either active end.
      const clipped: boolean =
        projectedUp.length === n &&
        projectedDown.length === n &&
        x.every(
          (value: number, index: number): boolean =>
            index === i ||
            (Object.is(projectedUp[index], value) &&
              Object.is(projectedDown[index], value)),
        ) &&
        (!Object.is(projectedUp[i], up[i]) ||
          !Object.is(projectedDown[i], down[i]));
      const span: number = clipped
        ? projectedUp[i]! - projectedDown[i]!
        : 2 * step;
      const divisor: number = span === 0 ? 2 * step : span;
      const a: number[] = f(clipped ? projectedUp : up);
      const b: number[] = f(clipped ? projectedDown : down);
      return a.map((v: number, k: number): number => (v - b[k]!) / divisor);
    }
    const columns: (readonly number[])[] = x.map(
      (_v: number, i: number): readonly number[] =>
        analytic?.[i] ?? difference(i),
    );
    return columns[0]!.map((_r: number, k: number): number[] =>
      columns.map((c: readonly number[]): number => c[k]!),
    );
  };
}

/*
 * A residual's squared length.
 */
function squared(r: readonly number[]): number {
  return r.reduce((sum: number, v: number): number => sum + v * v, 0);
}

/*
 * The normal matrix of some columns of a Jacobian.
 */
function gram(
  J: readonly (readonly number[])[],
  at: readonly number[],
): number[][] {
  return at.map((i: number): number[] =>
    at.map((j: number): number =>
      J.reduce(
        (s: number, row: readonly number[]): number => s + row[i]! * row[j]!,
        0,
      ),
    ),
  );
}

/*
 * Some columns of a Jacobian times a residual.
 */
function times(
  J: readonly (readonly number[])[],
  at: readonly number[],
  r: readonly number[],
): number[] {
  return at.map((i: number): number =>
    J.reduce(
      (s: number, row: readonly number[], k: number): number =>
        s + row[i]! * r[k]!,
      0,
    ),
  );
}

/*
 * A normal matrix with its damping on the diagonal.
 */
function damped(A: number[][], mu: number): number[][] {
  return A.map((row: number[], i: number): number[] =>
    row.map((v: number, j: number): number => (i === j ? v + mu : v)),
  );
}

/*
 * Completed task data of one descent, with no caller admission flag.
 */
export namespace descendDigitTasks {
  /** Residuals with an optional linearization of the same candidate. */
  export interface IReading extends IAutoMovieFitDigitDescent.IReading {
    jacobian?: () => number[][];
  }

  /** One descent using the prepared projection and variable resolution. */
  export interface IProps extends Omit<
    IAutoMovieFitDigitDescent.IProps,
    "project" | "step" | "read"
  > {
    read: (x: readonly number[]) => IReading;

    /** Apply the secondary correction only after the primary is within tolerance. */
    secondaryAfterPrimary?: boolean;
  }

  /*
   * Actual final accepted point and primary data, retained until its caller
   * releases them.
   */
  export interface IResult {
    /*
     * Final projected variables, in the original variable units and order.
     */
    values: number[];

    /*
     * Primary residual at values, metres, with its original dimension.
     */
    primary: readonly number[];

    /*
     * Primary derivatives at values, metres per variable unit, in
     * task-row/variable-column order.
     */
    primaryJacobian: readonly (readonly number[])[];
  }

  /*
   * Prepare the digit task-priority descent and retain the actual primary
   * linearization at its final accepted point. Every nonempty-variable stop
   * follows a Jacobian of that same point; empty variables have the exact
   * empty-column Jacobian. Rejected damping trials never replace its variables,
   * residual or Jacobian. The public descent returns only the variables, while
   * digit continuation uses this completed data for its original restart test.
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
  ): (props: descendDigitTasks.IProps) => descendDigitTasks.IResult {
    const all: readonly number[] = Array.from(
      { length: n },
      (_: unknown, i: number): number => i,
    );
    const completeJacobian: ReturnType<typeof prepareJacobian> = prepareJacobian(
      n,
      project,
      step,
    );
    return (props: descendDigitTasks.IProps): descendDigitTasks.IResult => {
      let x: number[] = [...project(props.start)];
      const opening: descendDigitTasks.IReading = props.read(x);
      let r1: number[] = [...opening.primary];
      let r2: number[] = [...opening.secondary];
      if (n === 0)
        return {
          values: x,
          primary: r1,
          primaryJacobian: r1.map((): number[] => []),
        };
      function together(at: readonly number[]): number[] {
        const reading: IAutoMovieFitDigitDescent.IReading = props.read(at);
        return [...reading.primary, ...reading.secondary];
      }
      function jacobian(
        at: readonly number[],
        reading: descendDigitTasks.IReading,
      ): number[][] {
        return (
          reading.jacobian?.() ??
          props.jacobian?.(at) ??
          completeJacobian(together, at, reading.jacobianColumns?.())
        );
      }
      let J: number[][] = jacobian(x, opening);
      let J1: number[][] = J.slice(0, r1.length);
      let J2: number[][] = J.slice(r1.length);
      let mu: number =
        TAU *
        Math.max(
          ...all.map(
            (i: number): number =>
              gram(J1, [i])[0]![0]! +
              (J2.length === 0 ? 0 : gram(J2, [i])[0]![0]!),
          ),
        );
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
        // descended to the variables' resolution: stopping at the first
        // iterate inside the tolerance left a lone point task up to that
        // tolerance short (1.05 mm on three unit links, where the same target
        // with a normal beside it was met within 0.5 mm).
        const primarySquared: number = squared(r1);
        const secondarySquared: number = squared(r2);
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
        const primaryGradient: number[] = times(J1, all, r1);
        const secondaryGradient: number[] | undefined =
          J2.length === 0 || !served ? undefined : times(J2, all, r2);
        const free: number[] = all.filter((i: number): boolean => {
          const gradient: number =
            primaryGradient[i]! + (secondaryGradient?.[i] ?? 0);
          if (gradient === 0) return true;
          const probe: number[] = [...x];
          probe[i] = x[i]! - Math.sign(gradient) * step;
          return Math.abs(project(probe)[i]! - x[i]!) >= step / 2;
        });
        if (free.length === 0) return null;
        const places: number[] = new Array<number>(n).fill(-1);
        free.forEach((i: number, place: number): void => {
          places[i] = place;
        });
        return {
          met,
          served,
          primarySquared,
          secondarySquared,
          free,
          local: useSecondary
            ? free.map((_v: number, i: number): number => i)
            : [],
          places,
          gram: gram(J1, free),
          right: free.map((i: number): number => -primaryGradient[i]!),
          secondary: useSecondary
            ? J2.map((row: number[]): number[] =>
                free.map((i: number): number => row[i]!),
              )
            : [],
        };
      }
      let linearization: ILinearization | null = linearized();
      while (linearization !== null) {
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
        const A1: number[][] = damped(G, mu);
        const solvePrimary: ((right: readonly number[]) => number[]) | null =
          AutoMovieEngineMath.prepareLinearSystem(A1);
        if (solvePrimary === null) break;
        const h1: number[] = solvePrimary(right);
        let h: number[] = h1;
        if (J2f.length !== 0) {
          const P: number[][] = free.map((_c: number, c: number): number[] =>
            solvePrimary(G.map((row: number[]): number => row[c]!)),
          );
          // N = I - P, P's columns solved above.
          const N: number[][] = free.map((_r: number, a: number): number[] =>
            free.map(
              (_c: number, c: number): number => (a === c ? 1 : 0) - P[c]![a]!,
            ),
          );
          const M: number[][] = J2f.map((row: number[]): number[] =>
            free.map((_c: number, c: number): number =>
              row.reduce(
                (s: number, v: number, a: number): number => s + v * N[a]![c]!,
                0,
              ),
            ),
          );
          const b: number[] = J2f.map(
            (row: number[], k: number): number =>
              r2[k]! +
              row.reduce(
                (s: number, v: number, a: number): number => s + v * h1[a]!,
                0,
              ),
          );
          const z: number[] | null = AutoMovieEngineMath.solveLinearSystem(
            damped(gram(M, local), mu),
            times(M, local, b).map((v: number): number => -v),
          );
          if (z !== null)
            h = h1.map(
              (v: number, a: number): number =>
                v +
                N[a]!.reduce(
                  (s: number, w: number, c: number): number => s + w * z[c]!,
                  0,
                ),
            );
        }
        let maximum: number = Math.max(
          ...h.map((v: number): number => Math.abs(v)),
        );
        if (maximum <= step) break;

        // Damped N is an approximate null complement. Once the primary is met,
        // its leakage can reject the full secondary step even when a shorter
        // step meets both tasks. Backtrack that same projected direction before
        // increasing damping, stopping at the original variable resolution.
        let scale: number = 1;
        let trial: number[] = x;
        let t1: number[] = r1;
        let t2: number[] = r2;
        let tried: descendDigitTasks.IReading = opening;
        let accepted: boolean = false;
        for (;;) {
          trial = [
            ...project(
              x.map((v: number, i: number): number => {
                const a: number = places[i]!;
                return a < 0 ? v : v + scale * h[a]!;
              }),
            ),
          ];
          tried = props.read(trial);
          t1 = [...tried.primary];
          t2 = [...tried.secondary];
          accepted = !served
            ? squared(t1) < primarySquared
            : Math.sqrt(squared(t1)) <= met && squared(t2) < secondarySquared;
          if (accepted || !served || J2.length === 0 || maximum / 2 <= step)
            break;
          scale /= 2;
          maximum /= 2;
        }
        if (accepted) {
          x = trial;
          r1 = t1;
          r2 = t2;
          J = jacobian(x, tried);
          J1 = J.slice(0, r1.length);
          J2 = J.slice(r1.length);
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
    };
  }
}

/*
 * The damping start of Levenberg-Marquardt relative to the largest diagonal
 * entry of the normal matrix (Madsen, Nielsen and Tingleff 2004, section 3.2,
 * tau = 1e-3 for a start believed close).
 */
const TAU: number = 1e-3;
/*
 * Quantities fixed by one accepted iterate, independent of damping retries.
 */
interface ILinearization {
  /*
   * Existing primary reach tolerance, metres, at this exact x/Jacobian.
   */
  met: number;

  /*
   * Whether the primary is served under that unchanged tolerance.
   */
  served: boolean;

  primarySquared: number;
  secondarySquared: number;

  /*
   * Active-set complement, in the original variable order.
   */
  free: number[];

  /** Coordinate indices of the reduced secondary system. */
  local: number[];

  /*
   * Each variable's place in the complement, -1 outside it.
   */
  places: number[];

  /*
   * Primary normal matrix before adding the changing damping.
   */
  gram: number[][];

  /*
   * Negative primary gradient restricted to those free variables.
   */
  right: number[];

  /*
   * Secondary Jacobian restricted to the same free variables.
   */
  secondary: number[][];
}
