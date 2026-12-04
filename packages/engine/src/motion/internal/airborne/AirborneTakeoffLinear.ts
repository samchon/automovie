import type {
  AutoMovieVector3Tuple,
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieQuaternion,
  IAutoMovieSolveAirborneTakeoff,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEnginePhysicalInertiaTensor } from "../../../physics/AutoMovieEnginePhysicalInertiaTensor";
import type { IPreparedPhysicalInertiaFactor } from "../../../internal/physical-inertia/IPreparedPhysicalInertiaFactor";
import { AutoMovieEngineMotionAirborneTakeoff } from "../../AutoMovieEngineMotionAirborneTakeoff";
import { AutoMovieEngineMotionTrajectory } from "../../AutoMovieEngineMotionTrajectory";
import { airborneInstantFactor } from "../../../internal/airborne-motion/airborneInstantFactor";

/*
 * The linearized shooting relation `angle = turning L - lagging` in the
 * take-off frame: `turning = integral I^-1 dt`, `lagging = integral I^-1 h
 * dt`.
 *
 * Explicit fixed integration keeps the original composite Simpson grid. For
 * adaptive shooting with a resolved angular budget, adaptive Simpson instead
 * estimates both integrals together. Each panel's absolute component errors E_A
 * and E_b contribute ||E_A||_F ||L|| + ||E_b||_2 radians; these panel norms are
 * summed by the triangle inequality, with ||L|| bounded by the larger projected
 * seed norm at request shares zero and one. The unprojected seed is affine in
 * the share, so convexity of its norm and radial projection give this bound
 * throughout continuation. This is the triangle/subordinate-norm estimate for
 * the relation A L-b. It controls seed quadrature, not the nonlinear flight or
 * its sensitivities. The latter still determine the full-request physical
 * residual and admission.
 * Parameter props: The shape history, flight, request, momentum ceiling and
 * integration mode.
 * Parameter into: The rotation from the root's axes into the take-off frame.
 * Parameter angularTolerance: The resolved shooting angular budget, radians;
 * omitted callers retain the fixed-grid seed. Adaptive physical integration
 * uses its own unchanged relative/absolute budgets.
 * Returns: The matrix in seconds per kg m² and the relative-motion angle in
 * radians.
 * In fixed mode, when the step is not positive and finite or
 * its count over the flight is not a safe integer.
 */
export function AirborneTakeoffLinear(
  props: Pick<
    IAutoMovieSolveAirborneTakeoff.IProps,
    | "history"
    | "start"
    | "end"
    | "h"
    | "integration"
    | "somersault"
    | "twist"
    | "maximum"
  >,
  into: IAutoMovieQuaternion,
  angularTolerance?: number,
): IAirborneTakeoffLinearResult {
  /*
   * A single inverse-inertia sample and its relative-motion rate.
   */
  interface ISample {
    /*
     * Inverse tensor in takeoff axes, 1/(kg m squared).
     */
    inverse: number[][];

    /*
     * I inverse times shape momentum, radians/second.
     */
    lag: IAutoMovieVector3;
  }

  /*
   * The two completed linear integrals.
   */
  type Relation = { turning: number[][]; lagging: number[] };
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(into);
  const intoBasis: readonly IAutoMovieVector3[] = [0, 1, 2].map(
    (axis: number): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(back, {
        x: axis === 0 ? 1 : 0,
        y: axis === 1 ? 1 : 0,
        z: axis === 2 ? 1 : 0,
      }),
  );
  function sample(t: number): ISample {
    const instant: IAutoMovieIntegrateAirborneRotation.IInstant = props.history(
      t,
    );
    const factor: IPreparedPhysicalInertiaFactor | undefined =
      airborneInstantFactor(instant);
    if (factor !== undefined) {
      const columns: IAutoMovieVector3[] = intoBasis.map(
        (basis: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineQuaternion.rotateVector(into, factor.solve(basis)),
      );
      return {
        inverse: [
          [columns[0]!.x, columns[1]!.x, columns[2]!.x],
          [columns[0]!.y, columns[1]!.y, columns[2]!.y],
          [columns[0]!.z, columns[1]!.z, columns[2]!.z],
        ],
        lag: AutoMovieEngineQuaternion.rotateVector(
          into,
          factor.solve(instant.relative),
        ),
      };
    }
    const { inertia, relative }: IAutoMovieIntegrateAirborneRotation.IInstant = instant;
    const { x, y, z }: IAutoMovieVector3 = inertia.moments;
    const inverse: number[][] = AutoMovieEnginePhysicalInertiaTensor.prepareCompute(
      [{ mass: 0, inertia: { x: 1 / x, y: 1 / y, z: 1 / z } }],
    )(
      [
        {
          centerOfMass: origin,
          inertiaRotation: AutoMovieEngineQuaternion.multiply(
            into,
            inertia.rotation,
          ),
        },
      ],
      origin,
    );
    return {
      inverse,
      lag: AutoMovieEngineKinematics.prepareApplyAutoMovieMomentumTensor(
        inverse,
      )(AutoMovieEngineQuaternion.rotateVector(into, relative)),
    };
  }
  function unpack(value: readonly number[]): Relation {
    return {
      turning: [value.slice(0, 3), value.slice(3, 6), value.slice(6, 9)],
      lagging: value.slice(9, 12),
    };
  }
  if (props.integration !== undefined && angularTolerance !== undefined) {
    const maximum: number = props.maximum ?? Infinity;
    const requests: readonly IRequest[] = [0, 1].map(
      (ratio: number): IRequest => ({
        somersault: 2 * Math.PI * props.somersault * ratio,
        twist: 2 * Math.PI * props.twist * ratio,
      }),
    );
    function bound(integral: readonly number[]): number {
      const { turning, lagging }: Relation = unpack(integral);
      return Math.max(
        ...requests.map(({ somersault, twist }: IRequest): number => {
          const local: number[] | null = AirborneTakeoffLinear.solve(turning, [
            somersault + lagging[0]!,
            twist + lagging[1]!,
            lagging[2]!,
          ]);
          if (local === null) return Math.abs(maximum);
          const magnitude: number = Math.hypot(...local);
          const scale: number = magnitude > maximum ? maximum / magnitude : 1;
          return Math.hypot(...local.map((v: number): number => scale * v));
        }),
      );
    }
    const value: number[] = AutoMovieEngineMotionAirborneTakeoff.prepareQuadrature({
      start: props.start,
      end: props.end,
      tolerance: angularTolerance,
      read: (t: number): readonly number[] => {
        const { inverse, lag }: ISample = sample(t);
        return [...inverse.flat(), lag.x, lag.y, lag.z];
      },
      prepareError: (
        integral: readonly number[],
      ): {
        weights: readonly number[];
        error: (error: readonly number[]) => number;
      } => {
        const momentum: number = bound(integral);
        return {
          weights: [momentum, 1],
          error: (error: readonly number[]): number => {
            const matrix: number = Math.hypot(...error.slice(0, 9));
            const lag: number = Math.hypot(...error.slice(9, 12));
            return (matrix === 0 ? 0 : matrix * momentum) + lag;
          },
        };
      },
      components: (error: readonly number[]): readonly number[] => [
        Math.hypot(...error.slice(0, 9)),
        Math.hypot(...error.slice(9, 12)),
      ],
    });
    return unpack(value);
  }

  const step: number =
    props.h ?? AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
  const steps: number = Math.ceil((props.end - props.start) / step);

  // The integration's own grid rule: a step that is not positive makes no
  // grid.
  if (step <= 0)
    throw new Error(`The take-off seed needs a positive step, got ${step}`);
  const turning: number[][] = [0, 1, 2].map((): number[] => [0, 0, 0]);
  const lagging: number[] = [0, 0, 0];
  const panel = (k: number): { start: number; end: number } => {
    const start: number = props.start + k * step;
    return { start, end: k === steps - 1 ? props.end : start + step };
  };
  let ended: ISample | undefined;
  for (let k: number = 0; k < steps; k++) {
    const { start, end } = panel(k);
    const first: ISample =
      ended !== undefined && Object.is(start, panel(k - 1).end)
        ? ended
        : sample(start);
    const middle: ISample = sample((start + end) / 2);
    const last: ISample = sample(end);
    for (const [{ inverse, lag }, weight] of [
      [first, (end - start) / 6],
      [middle, (4 * (end - start)) / 6],
      [last, (end - start) / 6],
    ] as const) {
      [lag.x, lag.y, lag.z].forEach((v: number, i: number): void => {
        lagging[i]! += weight * v;
        for (let j: number = 0; j < 3; j++)
          turning[i]![j]! += weight * inverse[i]![j]!;
      });
    }
    ended = last;
  }
  return { turning, lagging };
}

/*
 * The three-variable linear solve shared by the shooting start and Newton step.
 */
export namespace AirborneTakeoffLinear {
  /*
   * Adapt matrix rows to the engine's three-column linear solver without
   * mutation.
   * Parameter a: Three matrix rows, read only.
   * Parameter b: Three right-hand-side components, read only.
   * Returns: A fresh solution, or null for a matrix the engine's singularity
   * test rejects.
   *
   * States row orientation, the right-hand side, input ownership and the
   * nullable result. Delegates the unchanged Cramer solve and
   * determinant-to-column-norm rejection to AutoMovieEngineSolidVector.solve3;
   * this is not a conditioning or error certificate. Copy three columns and
   * the right-hand side, then delegate. Preserves the shooting solver's prior
   * singular behavior without a clamp, damping term or alternate numeric
   * policy. Constant work and storage for the fixed three-by-three system.
   * One adapter serves both the linearized takeoff start and every Newton
   * correction; the determinant algebra remains engine-owned. Input rows and
   * right-hand side are never mutated or retained; only fresh triples reach
   * the engine solver, and only its fresh result escapes.
   */
  export function solve(
    a: readonly number[][],
    b: readonly number[],
  ): number[] | null {
    function column(c: number): AutoMovieVector3Tuple {
      return [a[0]![c]!, a[1]![c]!, a[2]![c]!];
    }
    return AutoMovieEngineSolidVector.solve3(column(0), column(1), column(2), [
      b[0]!,
      b[1]!,
      b[2]!,
    ]);
  }
}

interface IRequest {
  /*
   * The somersault asked at one end of the continuation, radians.
   */
  somersault: number;

  /*
   * The twist asked there, radians.
   */
  twist: number;
}

interface IAirborneTakeoffLinearResult {
  turning: number[][];
  lagging: number[];
}
