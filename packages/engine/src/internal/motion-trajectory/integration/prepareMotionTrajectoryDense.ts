import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionTrajectoryDenseBuilder } from "./IMotionTrajectoryDenseBuilder";
import type { IMotionTrajectoryDenseProps } from "./IMotionTrajectoryDenseProps";
import type { IMotionTrajectoryDenseResult } from "./IMotionTrajectoryDenseResult";
import { fitMotionTrajectoryPolynomial } from "../polynomial/fitMotionTrajectoryPolynomial";
import { MOTION_TRAJECTORY_DEFECT_NODES } from "../polynomial/MOTION_TRAJECTORY_DEFECT_NODES";
import { prepareMotionTrajectoryPolynomialValue } from "../polynomial/prepareMotionTrajectoryPolynomialValue";
import { prepareMotionTrajectoryRotationCurve } from "../rotation/prepareMotionTrajectoryRotationCurve";
import { prepareMotionTrajectoryRotationCurveDerivative } from "../rotation/prepareMotionTrajectoryRotationCurveDerivative";
import { turnMotionTrajectoryQuaternion } from "../rotation/turnMotionTrajectoryQuaternion";
import type { IMotionTrajectoryDenseStep } from "../sampling/IMotionTrajectoryDenseStep";
import { applyRotationVectorJacobian } from "../../rotation/applyRotationVectorJacobian";
import { inverseRotationVectorJacobian } from "../../rotation/inverseRotationVectorJacobian";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Build a C1 dense step, optionally controlled by a paired physical defect.
 *
 * With rotationDefect, Enright and Hayes (2007), section 2.2, supply two
 * additional nodes .86/.93: the quartic supplies their first states, a quintic
 * u supplies their recomputed states, and the same constraints build quintic v.
 * See https://www.cs.toronto.edu/~wayne/research/papers/enright.pdf. Both
 * extensions are tested at method nodes and component extrema of their
 * value/derivative difference. These are error-estimator probes, not a
 * continuous certificate for an arbitrary black-box physical history. Factoring
 * known stationary endpoints preserves the real polynomial's stationary set;
 * rounded interior probes and accepted steps can differ from isolation of the
 * expanded floating-point coefficients.
 */
export function prepareMotionTrajectoryDense({
  empty,
  rate,
  defect,
}: IMotionTrajectoryDenseFixed): IMotionTrajectoryDenseBuilder {
  return (
    props: IMotionTrajectoryDenseProps,
  ): IMotionTrajectoryDenseResult | null => {
    const { t, h, x, q, end, stages }: IMotionTrajectoryDenseProps = props;
    const terms: number[][] =
      empty ??
      x.map((value: number, c: number): number[] => {
        const diff: number = end[c]! - value;
        const spline: number = h * stages[0]!.dx[c]! - diff;
        return [
          diff,
          spline,
          diff - h * stages[6]!.dx[c]! - spline,
          h *
            D.reduce(
              (sum: number, d: number, j: number): number =>
                sum + d * (stages[j]!.dx[c]! - stages[0]!.dx[c]!),
              0,
            ),
        ];
      });
    const turns: IAutoMovieVector3[] = [];
    if (q !== null) {
      const r: IAutoMovieVector3 = props.rotation!;
      const slope: IAutoMovieVector3 | null = inverseRotationVectorJacobian(
        r,
        stages[6]!.w!,
      );
      if (slope === null) return null;
      const spline: IAutoMovieVector3 = {
        x: h * stages[0]!.w!.x - r.x,
        y: h * stages[0]!.w!.y - r.y,
        z: h * stages[0]!.w!.z - r.z,
      };
      const last: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      const firstAlgebra: IAutoMovieVector3 = props.algebra![0]!;
      D.forEach((weight: number, j: number): void => {
        if (weight === 0) return;
        last.x += weight * (props.algebra![j]!.x - firstAlgebra.x);
        last.y += weight * (props.algebra![j]!.y - firstAlgebra.y);
        last.z += weight * (props.algebra![j]!.z - firstAlgebra.z);
      });
      turns.push(
        r,
        spline,
        {
          x: r.x - h * slope.x - spline.x,
          y: r.y - h * slope.y - spline.y,
          z: r.z - h * slope.z - spline.z,
        },
        { x: h * last.x, y: h * last.y, z: h * last.z },
      );
    }
    const base: IMotionTrajectoryDenseStep = {
      time: t,
      h,
      x,
      q,
      terms,
      turns,
    };
    if (defect === undefined) return { step: base, error: 0 };

    function prepareSample(
      step: IMotionTrajectoryDenseStep,
    ): (u: number) => ISample | null {
      const curve: (u: number) => IAutoMovieVector3 =
        prepareMotionTrajectoryRotationCurve(step.turns);
      const values: readonly ((u: number) => number)[] = step.terms.map(
        (c: number[]): ((u: number) => number) =>
          prepareMotionTrajectoryPolynomialValue(
            c[0]!,
            c[1]!,
            c[2]!,
            c[3]!,
            c[4],
          ),
      );
      return (u: number): ISample | null => {
        const r: IAutoMovieVector3 = curve(u);
        const orientation: IAutoMovieQuaternion = turnMotionTrajectoryQuaternion(
          q,
          r,
        )!;
        const state: number[] =
          x.length === 0
            ? x
            : values.map(
                (value: (u: number) => number, i: number): number =>
                  x[i]! + value(u),
              );
        const read: IAutoMovieIntegrateMotionTrajectory.IRate = rate(
          t + u * h,
          state,
          orientation,
        );
        const algebra: IAutoMovieVector3 | null = inverseRotationVectorJacobian(
          r,
          read.w!,
        );
        return algebra === null ? null : { rate: read, algebra };
      };
    }
    function fit(left: ISample, right: ISample): IMotionTrajectoryDenseStep {
      const vector: number[][] =
        x.length === 0
          ? terms
          : terms.map((c: number[], i: number): number[] =>
              fitMotionTrajectoryPolynomial(
                c[0]!,
                c[1]!,
                c[2]!,
                h * left.rate.dx[i]!,
                h * right.rate.dx[i]!,
              ),
            );
      const columns: number[][] = AXES.map((axis: "x" | "y" | "z"): number[] =>
        fitMotionTrajectoryPolynomial(
          turns[0]![axis],
          turns[1]![axis],
          turns[2]![axis],
          h * left.algebra[axis],
          h * right.algebra[axis],
        ),
      );
      return {
        time: t,
        h,
        x,
        q,
        terms: vector,
        turns: Array.from(
          { length: 5 },
          (_: unknown, i: number): IAutoMovieVector3 => ({
            x: columns[0]![i]!,
            y: columns[1]![i]!,
            z: columns[2]![i]!,
          }),
        ),
      };
    }
    const quartic: (u: number) => ISample | null = prepareSample(base);
    const left: ISample | null = quartic(MOTION_TRAJECTORY_DEFECT_NODES[0]);
    const right: ISample | null = quartic(MOTION_TRAJECTORY_DEFECT_NODES[1]);
    if (left === null || right === null) return null;
    const u: IMotionTrajectoryDenseStep = fit(left, right);
    const quintic: (u: number) => ISample | null = prepareSample(u);
    const refinedLeft: ISample | null = quintic(
      MOTION_TRAJECTORY_DEFECT_NODES[0],
    );
    const refinedRight: ISample | null = quintic(
      MOTION_TRAJECTORY_DEFECT_NODES[1],
    );
    if (refinedLeft === null || refinedRight === null) return null;
    const v: IMotionTrajectoryDenseStep = fit(refinedLeft, refinedRight);

    // The extrema belong to the actual paired polynomials, not a time grid.
    const roots: number[] = METHOD_NODES.slice();
    for (const axis of AXES) {
      const deltaD: number = u.turns[3]![axis] - v.turns[3]![axis];
      const deltaE: number = u.turns[4]![axis] - v.turns[4]![axis];
      const scale: number = Math.max(Math.abs(deltaD), Math.abs(deltaE));
      if (scale === 0) continue;
      const d: number = deltaD / scale;
      const e: number = deltaE / scale;

      // The paired difference is u²(1-u)²(d+u*e). Its derivative factors as
      // u(1-u)[2d+(-4d+3e)u-5e*u²]; 0 and 1 are already method nodes.
      roots.push(
        ...AutoMovieEngineMath.polynomialUnitRoots([
          2 * d,
          -4 * d + 3 * e,
          -5 * e,
        ]),
        ...AutoMovieEngineMath.polynomialUnitRoots([
          2 * d,
          -12 * d + 6 * e,
          12 * d - 24 * e,
          20 * e,
        ]),
      );
    }
    const nodes: readonly number[] = roots
      .sort((a: number, b: number): number => a - b)
      .filter(
        (node: number, index: number, sorted: readonly number[]): boolean =>
          index === 0 || node !== sorted[index - 1],
      );
    const extensions: readonly IExtension[] = [u, v].map(
      (step: IMotionTrajectoryDenseStep): IExtension => ({
        curve: prepareMotionTrajectoryRotationCurve(step.turns),
        derivative: prepareMotionTrajectoryRotationCurveDerivative(
          step.turns,
          h,
        ),
      }),
    );
    let error: number = 0;
    for (const node of nodes) {
      let previousQ: IAutoMovieQuaternion | undefined;
      let previousW: IAutoMovieVector3 | undefined;
      let previousError: number = 0;
      for (const { curve, derivative } of extensions) {
        const r: IAutoMovieVector3 = curve(node);
        const orientation: IAutoMovieQuaternion = turnMotionTrajectoryQuaternion(
          q,
          r,
        )!;
        const turned: IAutoMovieVector3 | null = applyRotationVectorJacobian(
          r,
          derivative(node),
        );
        if (turned === null) return null;
        const same: boolean =
          previousQ !== undefined &&
          previousW !== undefined &&
          Object.is(orientation.x, previousQ.x) &&
          Object.is(orientation.y, previousQ.y) &&
          Object.is(orientation.z, previousQ.z) &&
          Object.is(orientation.w, previousQ.w) &&
          Object.is(turned.x, previousW.x) &&
          Object.is(turned.y, previousW.y) &&
          Object.is(turned.z, previousW.z);
        const measured: number = same
          ? previousError
          : defect(t + node * h, orientation, turned);
        if (measured < 0)
          throw new Error("A continuous rotation defect must be nonnegative");
        previousQ = orientation;
        previousW = turned;
        previousError = measured;
        error = Math.max(error, measured);
        if (error > 1)
          return {
            step: v,
            error,
            probe: {
              time: t + node * h,
              q: {
                x: orientation.x,
                y: orientation.y,
                z: orientation.z,
                w: orientation.w,
              },
              w: { x: turned.x, y: turned.y, z: turned.z },
              error: measured,
            },
          };
      }
    }
    return { step: v, error };
  };
}

/**
 * One fresh RHS reading and its exact algebra derivative at a probe.
 */
interface ISample {
  /**
   * Vector/body rate from the actual RHS.
   */
  rate: IAutoMovieIntegrateMotionTrajectory.IRate;

  /**
   * Exact coordinate derivative of the probe's body rate.
   */
  algebra: IAutoMovieVector3;
}

/**
 * DOPRI5's original continuous-extension weights, from Hairer/Wanner CDOPRI.
 */
const D: readonly number[] = [
  -12715105075 / 11282082432,
  0,
  87487479700 / 32700410799,
  -10690763975 / 1880347072,
  701980252875 / 199316789632,
  -1453857185 / 822651844,
  69997945 / 29380423,
];

/**
 * Numeric coordinate names of a body-frame rotation vector.
 */
const AXES: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];

/**
 * The method's stage fractions, its endpoints and the two derivative nodes,
 * ascending.
 */
const METHOD_NODES: readonly number[] = [
  0,
  1 / 5,
  3 / 10,
  4 / 5,
  8 / 9,
  1,
  ...MOTION_TRAJECTORY_DEFECT_NODES,
].sort((a: number, b: number): number => a - b);

/**
 * One continuous extension's readers.
 */
interface IExtension {
  /**
   * Its rotation vector.
   */
  curve: (u: number) => IAutoMovieVector3;

  /**
   * The vector's rate, per second.
   */
  derivative: (u: number) => IAutoMovieVector3;
}

interface IMotionTrajectoryDenseFixed {
  /**
   * Optional shared empty coefficients for a zero-dimensional vector.
   */
  empty?: number[][];
  /**
   * The admitted pure RHS, used for four paired-extension probes.
   */
  rate: IAutoMovieIntegrateMotionTrajectory.IProps["f"];
  /**
   * Optional caller-owned normalized physical rotation defect.
   */
  defect: IAutoMovieIntegrateMotionTrajectory.IProps["rotationDefect"];
}
