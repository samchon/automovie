import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionTrajectoryFailure } from "../../AutoMovieEngineMotionTrajectoryFailure";
import {
  type IMotionTrajectoryDenseBuilder,
  type IMotionTrajectoryDenseResult,
  prepareMotionTrajectoryDense,
} from "./MotionTrajectoryDense";
import { MotionTrajectoryPartition } from "./MotionTrajectoryPartition";
import { MotionTrajectoryRead } from "./MotionTrajectoryRead";
import { MotionTrajectoryRotation } from "./MotionTrajectoryRotation";

/*
 * The adaptive Dormand-Prince 5(4) builder of integrateMotionTrajectory. Shared
 * rotation algebra and completed numeric readers have separate owners.
 */
export namespace MotionTrajectoryStepper {
  /*
   * A trajectory by the Dormand-Prince 5(4) pair under error control: each
   * step's error estimate, the difference of its two orders, is weighed
   * component by component against `absolute + relative × |value|` (the vector
   * state's larger of its two ends, as DOPCOR weighs it; the orientation's
   * rotation vector over the step by its length, this module's extension of the
   * same norm to the Lie algebra) in the root-mean-square norm, a step is
   * accepted when that norm is at most one, and the next step follows DOPCOR's
   * controller (`CONTROL`); a read between knots is the pair's continuous
   * extension of order four, the orientation the step's start turned by its
   * rotation vector's extension. With an explicit vector partition, each
   * same-unit block uses its Euclidean error and endpoint norms; the maximum of
   * those errors and the orientation's original RMS controls admission. Zero
   * error at zero scale is zero; nonzero error there rejects without an
   * absolute floor. An explicit physical rotation defect additionally uses the
   * paired quintic continuous extension and its actual angular derivative. Its
   * normalized error is combined by max with the unchanged RMS criterion.
   * Parameter props: The integrator's props, with a tolerance.
   * Parameter rate: The callback with the wrapper's vector-length and
   * required-angular-rate presence checks; finite numeric components remain a
   * caller premise.
   * Parameter step: The first step tried, seconds, positive.
   * Returns: The trajectory, its knots the accepted steps' ends.
   * When the existing time-resolution guard
   * catches the attempted step, including its roundoff margin, with the last
   * rejected estimates and optional physical probe. Foreign model errors
   * propagate unchanged.
   * When more than `ATTEMPTS` (DOPRI5's default `nmax`) step
   * attempts are needed.
   */
  export function prepareDormandPrince(
    props: IAutoMovieIntegrateMotionTrajectory.IProps,
    rate: (
      t: number,
      x: readonly number[],
      q: IAutoMovieQuaternion | null,
    ) => IAutoMovieIntegrateMotionTrajectory.IRate,
    step: number,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    const { start: t0, end: t1 } = props;
    const { relative, absolute } = props.tolerance!;
    const controlled: number = props.x0.length;
    const blocks: readonly number[] | undefined = props.tolerance!.blocks;
    const oriented: boolean = props.q0 !== undefined;
    let first: number = Math.min(step, t1 - t0);
    let initial: boolean = true;
    const steps: MotionTrajectoryRead.IDenseStep[] = [];
    let t: number = t0;
    let x: number[] = [...props.x0];
    const emptyTerms: number[][] | undefined =
      controlled === 0 ? [] : undefined;
    let q: IAutoMovieQuaternion | null = oriented
      ? AutoMovieEngineQuaternion.normalize(props.q0!)
      : null;
    let k1: IAutoMovieIntegrateMotionTrajectory.IRate = rate(t, x, q);
    let rateQ: IAutoMovieQuaternion | null = q;
    const buildDense: IMotionTrajectoryDenseBuilder =
      prepareMotionTrajectoryDense({
        empty: emptyTerms,
        rate,
        defect: props.rotationDefect,
      });
    const mesh: IMesh | undefined =
      props.partition === undefined
        ? undefined
        : {
            end: MotionTrajectoryPartition.prepareEnd(props.partition),
            split: MotionTrajectoryPartition.prepareSplit(props.partition),
          };
    let h: number = first;
    let rejected: boolean = false;
    let previous: number = CONTROL.previous;
    let rejection: AutoMovieEngineMotionTrajectoryFailure["rejection"];
    const exponent: number = 0.2 - CONTROL.beta * 0.75;

    // Each stage's node, coefficients and weighted sum, entry `i` for stage
    // `i + 1`, and the step's weighted error sum.
    const stages: readonly IStage[] = A.map(
      (row: readonly number[], i: number): IStage => ({
        node: C[i]!,
        row,
        sum: prepareSum(row, C[i]!),
      }),
    );
    const errorSum: ISum = prepareSum(E, 0);
    let attempts: number = 0;
    while (t < t1) {
      if (attempts > ATTEMPTS)
        throw new Error(
          `integrateMotionTrajectory: more than ${ATTEMPTS} adaptive steps are needed to reach ${t1} s from ${t} s`,
        );
      let last: boolean = t + CONTROL.stretch * h - t1 > 0;
      if (last) h = t1 - t;
      if (mesh !== undefined) {
        const end: number = mesh.end(t, last ? t1 : t + h);
        h = end - t;
        last = end === t1;
      }
      if (initial) {
        first = h;
        initial = false;
      }
      if (0.1 * Math.abs(h) <= Math.abs(t) * Number.EPSILON || t + h <= t)
        throw new AutoMovieEngineMotionTrajectoryFailure(
          t,
          h,
          rejection,
          props.errorScope,
        );
      ++attempts;
      // Tableau consistency sum(A_i)=C_i preserves a common stage exactly;
      // sum(E)=0 gives the same stable difference form for embedded error.
      const ks: IAutoMovieIntegrateMotionTrajectory.IRate[] = [k1];
      const us: (IAutoMovieVector3 | undefined)[] | undefined = oriented
        ? [k1.w]
        : undefined;

      // The last stage uses the fifth-order weights A[6], so its input is
      // the endpoint itself. A pure RHS leaves that input unchanged.
      let xn: number[] = x;
      let endpointQ: IAutoMovieQuaternion | null = q;
      let r: IAutoMovieVector3 | undefined;
      for (let i: number = 1; i < 7; i++) {
        const { node, row, sum }: IStage = stages[i]!;
        const xi: number[] =
          controlled === 0
            ? x
            : x.map((v: number, c: number): number => {
                const base: number = ks[0]!.dx[c]!;
                let increment: number = node * base;
                for (let j: number = 1; j < row.length; j++)
                  if (row[j] !== 0)
                    increment += row[j]! * (ks[j]!.dx[c]! - base);
                return v + h * increment;
              });
        const vi: IAutoMovieVector3 | undefined = oriented
          ? sum(us!, h)
          : undefined;
        const qi: IAutoMovieQuaternion | null = oriented
          ? MotionTrajectoryRotation.turn(q, vi)
          : null;
        const ki: IAutoMovieIntegrateMotionTrajectory.IRate = rate(
          t + node * h,
          xi,
          qi,
        );
        if (i === 6) {
          xn = xi;
          endpointQ = qi;
          r = vi;
        }
        ks.push(ki);
        if (oriented) us!.push(MotionTrajectoryRotation.dexpinv(vi, ki.w));
      }

      // Block norms cannot dilute the orientation's existing three-component
      // RMS. Without blocks, preserve the original componentwise arithmetic.
      let squares: number = 0;
      let blockError: number = 0;
      if (blocks === undefined) {
        for (let c: number = 0; c < controlled; c++) {
          const e: number =
            h *
            E.reduce(
              (s: number, w: number, j: number): number =>
                s + w * (ks[j]!.dx[c]! - ks[0]!.dx[c]!),
              0,
            );
          squares += ratio(
            e,
            absolute + relative * Math.max(Math.abs(x[c]!), Math.abs(xn[c]!)),
          );
        }
      } else {
        let c: number = 0;
        for (const width of blocks) {
          let error: number = 0;
          let from: number = 0;
          let to: number = 0;
          for (let i: number = 0; i < width; i++, c++) {
            const e: number =
              h *
              E.reduce(
                (s: number, w: number, j: number): number =>
                  s + w * (ks[j]!.dx[c]! - ks[0]!.dx[c]!),
                0,
              );
            error = Math.hypot(error, e);
            from = Math.hypot(from, x[c]!);
            to = Math.hypot(to, xn[c]!);
          }
          const scale: number =
            Math.sqrt(width) * absolute + relative * Math.max(from, to);
          blockError = Math.max(blockError, Math.sqrt(ratio(error, scale)));
        }
      }
      let rotationSquares: number = 0;
      if (oriented) {
        // The embedded weights sum to zero mathematically. Differencing
        // their shared first stage avoids a spurious defect for constant rates.
        const e: IAutoMovieVector3 = errorSum(us!, h)!;
        const scale: number =
          absolute + relative * AutoMovieEngineVector3.length(r!);
        rotationSquares =
          ratio(e.x, scale) + ratio(e.y, scale) + ratio(e.z, scale);
      }
      let norm: number =
        blocks === undefined
          ? Math.sqrt(
              (squares + rotationSquares) / (controlled + (oriented ? 3 : 0)),
            )
          : Math.max(blockError, oriented ? Math.sqrt(rotationSquares / 3) : 0);
      let dense: MotionTrajectoryRead.IDenseStep | undefined;
      const rms: number = norm;
      let physical: number | undefined;
      let kind: NonNullable<
        AutoMovieEngineMotionTrajectoryFailure["rejection"]
      >["kind"] = "rms";
      let probe: NonNullable<
        AutoMovieEngineMotionTrajectoryFailure["rejection"]
      >["probe"];
      if (norm <= 1) {
        const built: IMotionTrajectoryDenseResult | null =
          buildDense({
            t,
            h,
            x,
            q,
            end: xn,
            rotation: r,
            stages: ks,
            algebra: us,
          });
        if (built === null) {
          norm = Infinity;
          kind = "numeric-dense";
        } else {
          dense = built.step;
          physical = built.error;
          probe = built.probe;
          kind = "physical";
          norm = Math.max(norm, built.error);
        }
      }
      const stretched: number = norm ** exponent;
      if (norm > 1) {
        rejection = {
          step: h,
          rms,
          physical,
          kind,
          probe,
          start: oriented
            ? {
                q: { x: rateQ!.x, y: rateQ!.y, z: rateQ!.z, w: rateQ!.w },
                w: { x: ks[0]!.w!.x, y: ks[0]!.w!.y, z: ks[0]!.w!.z },
              }
            : undefined,
          end: oriented
            ? {
                q: {
                  x: endpointQ!.x,
                  y: endpointQ!.y,
                  z: endpointQ!.z,
                  w: endpointQ!.w,
                },
                w: { x: ks[6]!.w!.x, y: ks[6]!.w!.y, z: ks[6]!.w!.z },
              }
            : undefined,
        };
        const reduced: number =
          h / Math.min(1 / CONTROL.least, stretched / CONTROL.safety);
        if (mesh !== undefined && !mesh.split(t, reduced))
          throw new AutoMovieEngineMotionTrajectoryFailure(
            t,
            reduced,
            rejection,
            props.errorScope,
          );
        h = reduced;
        rejected = true;
        continue;
      }
      const shrink: number = Math.max(
        1 / CONTROL.most,
        Math.min(
          1 / CONTROL.least,
          stretched / previous ** CONTROL.beta / CONTROL.safety,
        ),
      );
      const next: number = rejected ? Math.min(h / shrink, h) : h / shrink;
      previous = Math.max(norm, CONTROL.previous);

      // Accepted: keep the continuous extension and step on from the last stage.
      const k7: IAutoMovieIntegrateMotionTrajectory.IRate = ks[6]!;
      steps.push(dense!);
      t = last ? t1 : t + h;
      x = xn;
      q = oriented ? AutoMovieEngineQuaternion.normalize(endpointQ!) : null;
      k1 = k7;
      rateQ = endpointQ;
      rejected = false;
      rejection = undefined;
      h = next;
    }

    return MotionTrajectoryRead.prepareDense(t0, t1, first, steps, { x, q });
  }

  /*
   * The Dormand-Prince 5(4) pair's nodes, its stages' coefficients (the last
   * row its fifth-order weights, so the last stage is the next step's first)
   * and the difference of its fifth- and fourth-order weights, the step's error
   * estimate (Dormand and Prince 1980, J Comput Appl Math 6:19-26), each read
   * digit by digit from Hairer and Wanner's DOPRI5 code, its subroutine
   * CDOPRI's `c`, `a` and `e`, as the MESA project's port
   * `num/private/mod_dopri5.f` carries it
   * (https://mesastar.org/mesa/num/private/mod_dopri5.f.gcov.html); the
   * coefficients that code leaves out (`a72`, `e2`) are zero.
   */
  const C: readonly number[] = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1];

  /*
   * The stages' coefficients, row `i` for stage `i + 1`.
   */
  const A: readonly (readonly number[])[] = [
    [],
    [1 / 5],
    [3 / 40, 9 / 40],
    [44 / 45, -56 / 15, 32 / 9],
    [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
    [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
    [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
  ];

  /*
   * The fifth-order weights less the fourth-order ones.
   */
  const E: readonly number[] = [
    71 / 57600,
    0,
    -71 / 16695,
    71 / 1920,
    -17253 / 339200,
    22 / 525,
    -1 / 40,
  ];

  /*
   * The step controller, as the same code's DOPCOR defaults and applies it,
   * read there line by line: the safety factor `safe`, the bounds `fac1` and
   * `fac2` on a step's change, the stabilizing exponent `beta` on the last
   * accepted error, the floor `previous` on that error (its `facold`, which
   * also starts there), and the share `stretch` of a step past which the last
   * one is taken to the end at once (its `1.01`).
   */
  const CONTROL: Readonly<IControl> = {
    safety: 0.9,
    least: 0.2,
    most: 10,
    beta: 0.04,
    previous: 1e-4,
    stretch: 1.01,
  };

  /*
   * The most step attempts, accepted and rejected together, one integration may
   * take: the same code's default `nmax` (100000, used when its caller passes
   * no maximum), tested as it tests `nstep > nmax` before each attempt. The
   * time-resolution guard alone, `0.1 |h| > |t| ε`, bounds the attempts only by
   * the doubles in the interval: from time zero under a tolerance below the
   * state's roundoff, where every tiny step is accepted, a step `h` repeats
   * until `t` reaches `h / (10 ε)`, about 4.5e14 steps.
   */
  const ATTEMPTS: number = 100000;

  /*
   * A weighted sum of rotation-vector rates times a step: `h Σ wⱼ uⱼ`.
   * Parameter weights: The weights, as many as the rates or fewer.
   * Parameter total: The exact mathematical weight sum from the tableau, C_i or
   * zero.
   * Returns: A reader of the sum, undefined without orientation.
   */
  function prepareSum(weights: readonly number[], total: number): ISum {
    return (
      us: readonly (IAutoMovieVector3 | undefined)[],
      h: number,
    ): IAutoMovieVector3 | undefined => {
      if (us[0] === undefined) return undefined;
      const origin: IAutoMovieVector3 = us[0];
      let x: number = total * origin.x;
      let y: number = total * origin.y;
      let z: number = total * origin.z;
      weights.forEach((w: number, j: number): void => {
        if (w === 0) return;
        x += w * (us[j]!.x - origin.x);
        y += w * (us[j]!.y - origin.y);
        z += w * (us[j]!.z - origin.z);
      });
      return { x: h * x, y: h * y, z: h * z };
    };
  }

  /*
   * One component's squared share of the error norm, zero for no error.
   * Parameter e: The component's error estimate.
   * Parameter scale: Its tolerance.
   * Returns: `(e / scale)²`, zero when `e` is zero.
   */
  function ratio(e: number, scale: number): number {
    return e === 0 ? 0 : (e / scale) ** 2;
  }

  /*
   * A weighted sum of the rates `us` times the step `h`.
   */
  interface ISum {
    (
      us: readonly (IAutoMovieVector3 | undefined)[],
      h: number,
    ): IAutoMovieVector3 | undefined;
  }

  /*
   * One stage of the pair.
   */
  interface IStage {
    /*
     * Its node, the share of the step it sits at.
     */
    node: number;

    /*
     * Its coefficients over the earlier stages.
     */
    row: readonly number[];

    /*
     * Its weighted sum of the rotation-vector rates.
     */
    sum: ISum;
  }

  /*
   * A reusable partition's two operations.
   */
  interface IMesh {
    /*
     * An existing interval's exact end, or the proposal, which becomes its end.
     */
    end: (start: number, proposed: number) => number;

    /*
     * Bisect a rejected interval.
     */
    split: (start: number, maximumStep?: number) => boolean;
  }

  interface IControl {
    safety: number;
    least: number;
    most: number;
    beta: number;
    previous: number;
    stretch: number;
  }
}
