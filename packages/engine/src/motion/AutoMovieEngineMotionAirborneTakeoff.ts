import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieQuaternion,
  IAutoMovieSolveAirborneTakeoff,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionTrajectory } from "./AutoMovieEngineMotionTrajectory";
import { AirborneQuadratureAggregate } from "./internal/AirborneQuadratureAggregate";
import type { AirborneQuadratureAggregateTypes } from "./internal/AirborneQuadratureAggregateTypes";
import { AirborneTakeoffAngles } from "./internal/airborne/AirborneTakeoffAngles";
import { AirborneTakeoffLinear } from "./internal/airborne/AirborneTakeoffLinear";
import { AirborneTakeoffTrial } from "./internal/airborne/AirborneTakeoffTrial";

/** Public take-off solving operations for Engine Motion. */
export namespace AutoMovieEngineMotionAirborneTakeoff {
  /** Newton iterations at most, a search work budget. */
  export const ITERATIONS: number = 12;
  /** Backtracking halvings at most per Newton iteration. */
  export const HALVINGS: number = 10;
  /** Default angular residual tolerance, radians. */
  export const TOLERANCE: number = 2 * Math.PI * 0.01;

  /**
   * Adaptive Simpson integration of a shooting seed's vector integrand.
   *
   * A panel compares one Simpson rule with two half-panel rules. Their difference
   * divided by 15 estimates the refined rule's error, and the same Richardson
   * correction forms its value (Gander and Gautschi, Adaptive
   * Quadrature--Revisited, BIT 40 (2000), 84--101,
   * https://www.cs.purdue.edu/homes/wxg/selected_works/section_07/160.pdf). The
   * caller measures each panel's componentwise absolute estimates in its output's
   * unit. Those measured errors are summed, and the panel with the largest error
   * is split until the global estimate meets the budget. A panel component whose
   * error added to that component's magnitude (the coarse integral of its
   * absolute value) leaves it unchanged in floating point is resolved and counts
   * no error, Gander and Gautschi's termination test: no refinement can move the
   * computed sum there. So a budget below the arithmetic's resolution ends once
   * every panel is resolved, instead of splitting every panel toward machine
   * width.
   * @param props The finite interval, pure integrand, output-error measure and
   * budget.
   * @returns The Richardson-corrected integral vector.
   * When the interval is not forward, dimensions change, the budget is
   * negative, or a required panel cannot be bisected at machine resolution.
   */
  export function quadrature(props: IQuadratureProps): number[] {
    /*
     * One leaf's samples, half rules and corrected integral/error vectors.
     */
    interface IPanel {
      /*
       * Start, seconds.
       */
      a: number;

      /*
       * End, seconds.
       */
      b: number;

      /*
       * Integrand at a.
       */
      fa: readonly number[];

      /*
       * Integrand at the midpoint.
       */
      fm: readonly number[];

      /*
       * Integrand at b.
       */
      fb: readonly number[];

      /*
       * Integrand at the first quarter.
       */
      fl: readonly number[];

      /*
       * Integrand at the third quarter.
       */
      fr: readonly number[];

      /*
       * Left half's Simpson integral.
       */
      left: number[];

      /*
       * Right half's Simpson integral.
       */
      right: number[];

      /*
       * Richardson-corrected integral.
       */
      value: number[];

      /*
       * Absolute componentwise Richardson error estimates.
       */
      error: number[];
    }
    if (props.t1 <= props.t0)
      throw new Error("AirborneTakeoffQuadrature needs a forward interval");
    if (props.tolerance < 0)
      throw new Error(
        "AirborneTakeoffQuadrature needs a nonnegative error budget",
      );
    let dimensions: number | undefined;
    function read(t: number): readonly number[] {
      const value: readonly number[] = props.read(t);
      dimensions ??= value.length;
      if (dimensions === 0 || value.length !== dimensions)
        throw new Error(
          `AirborneTakeoffQuadrature needs a nonempty fixed-dimension vector at ${t} s`,
        );
      return [...value];
    }
    function simpson(
      a: number,
      b: number,
      fa: readonly number[],
      fm: readonly number[],
      fb: readonly number[],
    ): number[] {
      return fa.map(
        (v: number, i: number): number =>
          ((b - a) / 6) * (v + 4 * fm[i]! + fb[i]!),
      );
    }
    function panel(
      a: number,
      b: number,
      fa: readonly number[],
      fm: readonly number[],
      fb: readonly number[],
      coarse: readonly number[],
    ): IPanel {
      const m: number = a + (b - a) / 2;
      const l: number = a + (m - a) / 2;
      const r: number = m + (b - m) / 2;
      if (a >= l || l >= m || m >= r || r >= b)
        throw new Error(
          `AirborneTakeoffQuadrature cannot resolve ${a} to ${b} s`,
        );
      const fl: readonly number[] = read(l);
      const fr: readonly number[] = read(r);
      const left: number[] = simpson(a, m, fa, fl, fm);
      const right: number[] = simpson(m, b, fm, fr, fb);
      const delta: number[] = left.map(
        (v: number, i: number): number => (v + right[i]! - coarse[i]!) / 15,
      );
      const value: number[] = left.map(
        (v: number, i: number): number => v + right[i]! + delta[i]!,
      );

      return {
        a,
        b,
        fa,
        fm,
        fb,
        fl,
        fr,
        left,
        right,
        value,
        // A component whose estimated error leaves the whole integral's
        // magnitude unchanged in floating point is resolved: no refinement
        // can move the computed sum (Gander and Gautschi's termination test,
        // is + (i2 - i1) == is).
        error: delta.map((v: number, i: number): number =>
          scale[i]! + Math.abs(v) === scale[i]! ? 0 : Math.abs(v),
        ),
      };
    }
    const fa: readonly number[] = read(props.t0);
    const fm: readonly number[] = read(props.t0 + (props.t1 - props.t0) / 2);
    const fb: readonly number[] = read(props.t1);
    // Each component's magnitude the roundoff test reads: the coarse Simpson
    // integral of its absolute value over the whole interval.
    const scale: readonly number[] = simpson(
      props.t0,
      props.t1,
      fa.map(Math.abs),
      fm.map(Math.abs),
      fb.map(Math.abs),
    );
    const leaves: IPanel[] = [
      panel(
        props.t0,
        props.t1,
        fa,
        fm,
        fb,
        simpson(props.t0, props.t1, fa, fm, fb),
      ),
    ];
    if (props.separable !== undefined) {
      const tree: AirborneQuadratureAggregateTypes.ITree<IPanel> =
        AirborneQuadratureAggregate(leaves[0]!, props.separable.components);
      for (;;) {
        const { value, roundoff }: AirborneQuadratureAggregateTypes.IRead =
          tree.read();
        const weights: readonly number[] = props.separable.weights(value);
        const rounding: number = props.error(value, roundoff);
        if (rounding < 0)
          throw new Error(
            "AirborneTakeoffQuadrature received an invalid panel error",
          );
        if (tree.estimate(weights, rounding) <= props.tolerance)
          return [...value];
        const worst: AirborneQuadratureAggregateTypes.ILeaf<IPanel> =
          tree.worst(weights);
        const selected: IPanel = worst.panel;
        // No leaf left with an error the budget weighs: every one is resolved,
        // and the rest is the arithmetic's own roundoff.
        if (
          props.separable
            .components(selected.error)
            .every((c: number, i: number): boolean => c * weights[i]! === 0)
        )
          return [...value];
        const middle: number = selected.a + (selected.b - selected.a) / 2;
        tree.replace(
          worst,
          panel(
            selected.a,
            middle,
            selected.fa,
            selected.fl,
            selected.fm,
            selected.left,
          ),
          panel(
            middle,
            selected.b,
            selected.fm,
            selected.fr,
            selected.fb,
            selected.right,
          ),
        );
      }
    }
    for (;;) {
      const value: number[] = Array.from(
        { length: dimensions! },
        (): number => 0,
      );
      for (const leaf of leaves)
        for (let i: number = 0; i < value.length; i++)
          value[i]! += leaf.value[i]!;
      let estimate: number = 0;
      let worst: number = 0;
      let largest: number = -1;
      for (let i: number = 0; i < leaves.length; i++) {
        const score: number = props.error(value, leaves[i]!.error);
        if (score < 0)
          throw new Error(
            "AirborneTakeoffQuadrature received an invalid panel error",
          );
        estimate += score;
        if (score > largest) {
          largest = score;
          worst = i;
        }
      }
      if (estimate <= props.tolerance) return value;
      const leaf: IPanel = leaves[worst]!;
      const m: number = leaf.a + (leaf.b - leaf.a) / 2;
      leaves.splice(
        worst,
        1,
        panel(leaf.a, m, leaf.fa, leaf.fl, leaf.fm, leaf.left),
        panel(m, leaf.b, leaf.fm, leaf.fr, leaf.fb, leaf.right),
      );
    }
  }

  /**
   * The take-off angular momentum that turns a body in flight through the
   * requested somersault and twist and lands it with no tilt (#3426), for a given
   * shape history and flight.
   *
   * The flight uses Yeadon's somersault, tilt and twist terminology
   * (https://www.lboro.ac.uk/microsites/ssehs/biomechanics/papers/nutation.pdf).
   * In this module's coordinate convention the body's attitude in the frame's
   * axes `F` relative to its take-off, `(q0 F)⁻¹ q(t) F`, the identity at
   * take-off whatever the frame, is `Rx(φ) Rz(θ) Ry(ψ)`, a somersault `φ` about
   * the frame's lateral axis X, then a tilt `θ` about its forward axis Z, then a
   * twist `ψ` about the body's long axis Y (`angles`). The somersault and the
   * twist are unwrapped across the integrator's default step, so a whole turn
   * reads 2π and not zero. The returned residual at touchdown is always against
   * the full request, `[φ - 2π somersault, θ, ψ - 2π twist]`, even when
   * continuation stops early.
   *
   * The linearized start is `(∫ I⁻¹ dt)⁻¹ (turns + ∫ I⁻¹ h dt)`, the integrals by
   * Simpson's rule: the fixed integration grid in fixed mode, or adaptive
   * quadrature against the shooting angular budget in adaptive mode. That seed
   * estimate does not certify the nonlinear flight. Newton's Jacobian is the
   * forward sensitivity of that same flight, integrated with the orientation (`s'
   * = f_y s + f_p`, SUNDIALS CVODES, section 4.2.6,
   * https://sundials.readthedocs.io/en/latest/cvodes/Mathematics_link.html),
   * carried into the derivatives of Yeadon's angles. It does not difference
   * separately adapted integrations at machine-epsilon momentum offsets.
   * Continuation scales the whole turn request: a missed stage is halved, an
   * accepted stage advances and doubles the next increment (Allgower and Georg,
   * Introduction to Numerical Continuation Methods), down to the request's
   * angular tolerance. Newton's starts and trial steps are projected onto the
   * momentum ball when a ceiling is given, and a projected trial is accepted only
   * if it lowers the residual (projected search, Bertsekas 1982,
   * https://web.mit.edu/dimitrib/www/ProjectedNewton.pdf). The ceiling bounds the
   * search as well as the answer; a projected point outside the angular tolerance
   * remains a miss. The search's flights are integrated under the embedded error
   * estimate alone; given a momentum budget, the solution's momentum is then
   * integrated once more under it, with its sensitivity, and that judged flight
   * is the one returned, played back and whose residual decides the miss, so the
   * momentum control is paid once, by the flight that is shown; without one the
   * search's own solution is that flight.
   * @param props The shape's history, the flight, the take-off frame, the request
   * and its bounds.
   * @returns The momentum, its residual and whether the request is met.
   * When the flight or the tolerance is not positive, or the shape history's
   * linearized take-off cannot be solved.
   */
  export function solve(
    props: IAutoMovieSolveAirborneTakeoff.IProps,
  ): IAutoMovieSolveAirborneTakeoff.ISolution {
    const flight: number = props.t1 - props.t0;
    if (flight <= 0)
      throw new Error(`The take-off needs a positive flight, got ${flight}`);
    const tolerance: number =
      props.tolerance ?? AutoMovieEngineMotionAirborneTakeoff.TOLERANCE;

    // The continuation halves a missed stage down to the share the tolerance
    // resolves, tolerance / |request|; a tolerance that is not positive leaves
    // no such share to stop at.
    if (tolerance <= 0)
      throw new Error(
        `The take-off needs a positive tolerance, got ${tolerance}`,
      );

    const axes: IAutoMovieQuaternion =
      props.frame ?? AutoMovieEngineQuaternion.identity();
    const frame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(props.q0, axes),
    );

    /*
     * The actual physical point, optionally promoted to integrated sensitivities.
     */
    type IPoint = AirborneTakeoffTrial.IPoint;
    const operation: AirborneTakeoffTrial.IOperation = AirborneTakeoffTrial(
      props,
      axes,
      frame,
    );
    function norm(r: readonly number[]): number {
      return Math.hypot(...r);
    }

    /*
     * Euclidean projection onto the admitted momentum ball, used only for search
     * points.
     */
    function projected(values: readonly number[]): number[] {
      const magnitude: number = norm(values);
      const maximum: number = props.maximum ?? Number.POSITIVE_INFINITY;
      const scale: number = magnitude > maximum ? maximum / magnitude : 1;
      return values.map((v: number): number => scale * v);
    }

    // Newton from a start toward one request, backtracking by halves.
    function newton(
      start: readonly number[],
      target: readonly number[],
      known?: IPoint,
    ): IPoint {
      let local: number[] = projected(start);
      let evaluated: IPoint = operation.evaluate(local, target, true, known);
      let error: number = norm(evaluated.r);
      let rejected: IPoint | undefined;
      for (
        let k: number = 0;
        k < AutoMovieEngineMotionAirborneTakeoff.ITERATIONS &&
        error > tolerance;
        k++
      ) {
        const delta: number[] | null = AirborneTakeoffLinear.solve(
          evaluated.jacobian!,
          evaluated.r,
        );
        if (delta === null) break;

        // Backtrack: halve the step until it lowers the residual.
        let scale: number = 1;
        let next: number[] = local;
        let after: IPoint = evaluated;
        for (
          let h: number = 0;
          h <= AutoMovieEngineMotionAirborneTakeoff.HALVINGS;
          h++
        ) {
          const trial: number[] = projected(
            local.map((v: number, i: number): number => v - scale * delta[i]!),
          );
          // One integration a trial, with its sensitivity: an accepted trial is
          // the next Newton point and needs its Jacobian, and a full step is
          // the usual outcome, so a trial is not integrated twice.
          const tr: IPoint = operation.evaluate(
            trial,
            target,
            true,
            evaluated,
            rejected,
          );
          const trialError: number = norm(tr.r);
          if (trialError < error) {
            next = trial;
            after = tr;
            error = trialError;
            break;
          }
          rejected = tr;
          scale /= 2;
        }
        if (next === local) break;
        local = next;
        evaluated = after;
      }
      return evaluated;
    }

    try {
      const { turning, lagging } = AirborneTakeoffLinear(
        props,
        AutoMovieEngineQuaternion.inverse(axes),
        props.integration === undefined ? undefined : tolerance,
      );

      // Continue the whole request, since even a plain somersault can couple to tilt.
      function linearized(share: number): number[] {
        const start: number[] | null = AirborneTakeoffLinear.solve(turning, [
          2 * Math.PI * props.somersault * share + lagging[0]!,
          2 * Math.PI * props.twist * share + lagging[1]!,
          lagging[2]!,
        ]);
        if (start === null)
          throw new Error(
            "The take-off's shape history gives a singular inertia over the flight",
          );
        return start;
      }
      function request(share: number): number[] {
        return [
          2 * Math.PI * props.somersault * share,
          0,
          2 * Math.PI * props.twist * share,
        ];
      }
      const smallest: number =
        tolerance / Math.max(tolerance, norm(request(1)));
      let reached: number = 0;
      let accepted: IPoint | null = null;
      let stage: number = 1;
      let solved: IPoint = newton(linearized(stage), request(stage));
      for (;;) {
        if (norm(solved.r) <= tolerance) {
          accepted = solved;
          reached += stage;
          const left: number = 1 - reached;
          if (Math.abs(left) <= 0) break;
          stage =
            Math.sign(left) * Math.min(Math.abs(left), 2 * Math.abs(stage));
        } else {
          stage /= 2;

          // Below the share the tolerance resolves, or below the resolution of
          // the share already reached (reached + stage === reached), a stage
          // moves no request. The second test bounds the halvings by binary64's
          // precision and exponent range (at most 1075 from a whole stage, when
          // it underflows to zero) where a tiny tolerance underflows `smallest`
          // itself to zero.
          if (Math.abs(stage) < smallest || reached + stage === reached) {
            solved = accepted ?? solved;
            break;
          }
        }
        solved = newton(
          accepted === null ? linearized(reached + stage) : accepted.local,
          request(reached + stage),
          accepted ?? solved,
        );
      }
      // The solution's flight judged once under the momentum budget: the
      // flight that is played back and whose residual is reported.
      const { local } = solved;
      // Without a momentum budget the search's own control is the judged one,
      // so its solution is the judged flight and is not integrated again.
      const judged: IPoint =
        props.momentumTolerance === undefined
          ? operation.retarget(solved, request(1))
          : operation.evaluate(
              local,
              request(1),
              true,
              undefined,
              undefined,
              true,
            );
      const { r } = judged;
      const momentum: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(frame, {
          x: local[0]!,
          y: local[1]!,
          z: local[2]!,
        });
      const magnitude: number = AutoMovieEngineVector3.length(momentum);
      return {
        momentum,
        residual: {
          somersault: r[0]! / (2 * Math.PI),
          tilt: r[1]! / (2 * Math.PI),
          twist: r[2]! / (2 * Math.PI),
        },
        met:
          norm(r) <= tolerance &&
          magnitude <= (props.maximum ?? Number.POSITIVE_INFINITY),
        flight: judged.flight,
      };
    } finally {
      operation.clear();
    }
  }

  /**
   * Read Yeadon's somersault, tilt and twist angles in radians.
   *
   * @param frame The frame in which the attitude is measured.
   * @param q The body's orientation quaternion.
   * @returns The three attitude angles in radians.
   */
  export function angles(
    frame: IAutoMovieQuaternion,
    q: IAutoMovieQuaternion,
  ): IAutoMovieSolveAirborneTakeoff.IAngles {
    return AirborneTakeoffAngles(AutoMovieEngineQuaternion.inverse(frame), q);
  }

  /**
   * Accumulate whole turns on the same nearest-angle branches as the public
   * takeoff reader. A turn between observations must remain below pi radians.
   * @param flight The actual solved numeric flight.
   * @param frame Unit reference orientation, inverted once for this pass.
   * @returns Unwrapped endpoint angles, radians.
   *
   * States observations, units, reference ownership and winding premise. The
   * nearest principal branch follows continuity under the stated pi bound.
   * Invert once, read the existing chart, accumulate the two cyclic angles.
   * Observes on the default step without a new angle tolerance.
   * Linear reads in flight duration over the original observation step. Both
   * public and shooting paths share this unchanged branch calculation. Only
   * current numeric angles survive each read; no history is retained.
   */
  export function unwrapped(
    flight: IAutoMovieIntegrateAirborneRotation.IFlight,
    frame: IAutoMovieQuaternion,
  ): IAutoMovieSolveAirborneTakeoff.IAngles {
    const into: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(frame);
    let somersault: number = 0;
    let twist: number = 0;
    let tilt: number = 0;
    const step: number =
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
    const count: number = Math.ceil((flight.t1 - flight.t0) / step) + 1;
    for (let k: number = 0; k < count; k++) {
      const seconds: number =
        k === count - 1 ? flight.t1 : flight.t0 + k * step;
      const angles: IAutoMovieSolveAirborneTakeoff.IAngles =
        AirborneTakeoffAngles(into, flight.orientation(seconds));
      somersault =
        angles.somersault +
        2 *
          Math.PI *
          Math.round((somersault - angles.somersault) / (2 * Math.PI));
      twist =
        angles.twist +
        2 * Math.PI * Math.round((twist - angles.twist) / (2 * Math.PI));
      tilt = angles.tilt;
    }
    return { somersault, tilt, twist };
  }
  /** A vector integrand and the error budget {@link quadrature} meets. */
  export interface IQuadratureProps {
    /** Interval start, seconds. */
    t0: number;

    /** Interval end, seconds, after `t0`. */
    t1: number;

    /**
     * The integrand: pure and finite, returning one vector whose length is the
     * same at every second.
     */
    read: (seconds: number) => readonly number[];

    /** The error budget, nonnegative, in the unit of `error`. */
    tolerance: number;

    /**
     * Measure one panel's error from its componentwise absolute error
     * estimates and the current whole integral: nonnegative and norm-like;
     * `Infinity` asks for refinement.
     */
    error: (value: readonly number[], error: readonly number[]) => number;

    /**
     * An exact decomposition `error(value, e) = weights(value) · components(e)`
     * with nonnegative coordinates of fixed length, which lets the search skip
     * a full scan after each split. The caller guarantees the identity; absent,
     * every split rescans every panel.
     */
    separable?: IQuadratureSeparable;
  }

  /** The decomposition of an error measure, as separable states it. */
  export interface IQuadratureSeparable {
    /**
     * A panel's error coordinates, nonnegative, independent of the whole
     * integral.
     */
    components: (error: readonly number[]) => readonly number[];

    /**
     * The coordinates' current weights, nonnegative, recomputed once per
     * integral.
     */
    weights: (value: readonly number[]) => readonly number[];
  }
}
