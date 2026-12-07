import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { solveDenseActiveSet } from "../active-set-solver/solveDenseActiveSet";
import { inverse as inverseMatrix2 } from "../matrix/matrix2";
import type { IPhysicalBalanceProgramTerms } from "./IPhysicalBalanceProgramTerms";
import { physicalBalanceDiagonal } from "./physicalBalanceDiagonal";
import { physicalBalanceMagnitudeRows } from "./physicalBalanceMagnitudeRows";
import { physicalBalanceSubmitted } from "./physicalBalanceSubmitted";
import { physicalBalanceWithBlock } from "./physicalBalanceWithBlock";
import { preparePhysicalBalanceCopRows } from "./preparePhysicalBalanceCopRows";
import { preparePhysicalBalanceQuadraticTask } from "./preparePhysicalBalanceQuadraticTask";
import { preparePhysicalBalanceRateRows } from "./preparePhysicalBalanceRateRows";

export function preparePhysicalBalanceIcpControllerQp(
  fixed: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpFixed,
): (
  input: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpInput,
) => AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpSolution | null {
  /*
   * One solve of IHMC's capture-point feedback program over x = (dCoP, dCMP): the
   * centre of pressure's offset from its feed-forward and the pivot's offset from
   * the centre of pressure, with the angular momentum on, as Zulu's
   * `useAngularMomentum` sets it.
   *
   * Every term is in the reference's 1/2 x^T H x - h^T x form
   * (`ICPControllerQPSolver` l.45-53, l.861): a task (x - o)^T W (x - o) adds W
   * to H and W o to h. The program is strictly convex, the CoP and CMP feedback
   * weights being positive definite, so its minimizer is unique and the
   * reference's warm-started active set (l.865-866) changes only the iterations;
   * `solveDenseActiveSet` solves it cold.
   *
   * A program the solver cannot solve gives null, as `solve()` returns false then
   * (l.871-882).
   * @param fixed The program's weights, margin and control period; weights are
   * the reference's, the rate weights already divided by the control period
   * squared.
   * @returns The solve of the program's terms, points and matrices in the caller's
   * horizontal frame, metres: the feedback pair, or null.
   * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPSolver.java
   * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPInputCalculator.java
   * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPConstraintCalculator.java
   * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPSolver.java
   * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPInputCalculator.java
   * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPConstraintCalculator.java
   */
  const { dynamicsWeight, directionWeight } = fixed;
  const empty: IPhysicalBalanceProgramTerms = {
    quadratic: Array.from({ length: 4 }, (): number[] =>
      new Array<number>(4).fill(0),
    ),
    linear: new Array<number>(4).fill(0),
  };
  const cmpBlock: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
    physicalBalanceDiagonal(fixed.cmpWeight);
  const rateBlock: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
    physicalBalanceDiagonal(fixed.rateWeight);
  const copRate0: ReturnType<typeof preparePhysicalBalanceQuadraticTask> =
    preparePhysicalBalanceQuadraticTask(0, fixed.copCmpRateWeight);
  const copRate2: ReturnType<typeof preparePhysicalBalanceQuadraticTask> =
    preparePhysicalBalanceQuadraticTask(2, fixed.copCmpRateWeight);
  const rate0: ReturnType<typeof preparePhysicalBalanceQuadraticTask> =
    preparePhysicalBalanceQuadraticTask(0, fixed.rateWeight);
  const rate2: ReturnType<typeof preparePhysicalBalanceQuadraticTask> =
    preparePhysicalBalanceQuadraticTask(2, fixed.rateWeight);
  const copRows: ReturnType<typeof preparePhysicalBalanceCopRows> = preparePhysicalBalanceCopRows(
    fixed.safeDistance,
  );
  const rateRows: ReturnType<typeof preparePhysicalBalanceRateRows> = preparePhysicalBalanceRateRows(
    fixed.dt,
  );
  return (
    input: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpInput,
  ): AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpSolution | null => {
  // CoP feedback minimization dCoP^T Q dCoP (l.605-609; InputCalculator
  // l.35-38, l.216-224) and CMP feedback minimization dCMP^T Q dCMP
  // (l.614-618; l.50-53, l.234-242).
    const weighted: IPhysicalBalanceProgramTerms = physicalBalanceWithBlock(
      physicalBalanceWithBlock(empty, 0, 0, input.copWeight),
      2,
      2,
      cmpBlock,
    );

  // Feedback rate (l.623-633; InputCalculator l.65-102, l.177-192,
  // l.252-261): each feedback toward its previous solution at the CoP-CMP
  // rate weight, and the total feedback dCoP + dCMP toward the previous
  // total at the feedback rate weight, whose cross blocks couple the two.
  // The previous total is their sum (l.913-918).
    const total: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
      x: input.previous.cop.x + input.previous.cmp.x,
      y: input.previous.cop.y + input.previous.cmp.y,
    };
    const separate: IPhysicalBalanceProgramTerms = copRate2(
      copRate0(weighted, input.previous.cop),
      input.previous.cmp,
    );
    const together: IPhysicalBalanceProgramTerms = rate2(
      rate0(separate, total),
      total,
    );
    const rated: IPhysicalBalanceProgramTerms = physicalBalanceWithBlock(
      physicalBalanceWithBlock(together, 0, 2, rateBlock),
      2,
      0,
      rateBlock,
    );

  // Dynamics (l.748-752; InputCalculator l.107-137, l.271-280): J x = e with
  // J = [K^-1, K^-1], weighted by w I: J^T w J into H and J^T w e into h.
    const inverse: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
    inverseMatrix2(input.gains);
    const jacobian: number[][] = [0, 1].map((r: number): number[] => [
      inverse[r]![0],
      inverse[r]![1],
      inverse[r]![0],
      inverse[r]![1],
    ]);
    const dynamics: IPhysicalBalanceProgramTerms = {
    quadratic: Array.from(
      { length: 4 },
      (_: unknown, i: number): number[] =>
        Array.from(
          { length: 4 },
          (__: unknown, j: number): number =>
            dynamicsWeight *
            (jacobian[0]![i]! * jacobian[0]![j]! +
              jacobian[1]![i]! * jacobian[1]![j]!),
        ),
    ),
    linear: Array.from(
      { length: 4 },
      (_: unknown, i: number): number =>
        dynamicsWeight *
        (jacobian[0]![i]! * input.error.x + jacobian[1]![i]! * input.error.y),
    ),
  };
    let program: IPhysicalBalanceProgramTerms = physicalBalanceSubmitted(
      rated,
      dynamics,
    );

  // Feedback direction (l.765-772; InputCalculator l.143-165): the cross
  // product of the feedback with the desired direction, d_y (dCoP + dCMP)_x
  // - d_x (dCoP + dCMP)_y, driven to zero. The reference multiply-adds this
  // row into the dynamics task's own input, never reset in between, and
  // submits that input again (l.770-771), so the program counts the
  // dynamics task twice whenever the direction weight is not zero; this
  // port keeps that. The direction is normalized as `setDesiredFeedbackDirection`
  // does (l.500-505): a zero direction has no normal, where the reference's
  // division gives not a number and its program fails, so the program fails
  // here before dividing.
    if (directionWeight !== 0) {
      const norm: number = Math.hypot(input.direction.x, input.direction.y);
      if (norm === 0) return null;
      const d: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
        x: input.direction.x * (1 / norm),
        y: input.direction.y * (1 / norm),
      };
      const row: number[] = [d.y, -d.x, d.y, -d.x];
      program = physicalBalanceSubmitted(program, {
      quadratic: dynamics.quadratic.map((line, i: number): number[] =>
        line.map(
          (value: number, j: number): number =>
            value + directionWeight * row[i]! * row[j]!,
        ),
      ),
      linear: dynamics.linear,
    });
    }

    const rows: AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] = [
      ...copRows(input.support, input.feedForwardCop),
      ...physicalBalanceMagnitudeRows(input.maximum),
      ...rateRows(input.rateLimit, total),
    ];
    const solution: number[] | null = solveDenseActiveSet({
      quadratic: program.quadratic,
      linear: program.linear,
      rows,
    });
    return solution
      ? {
          cop: { x: solution[0]!, y: solution[1]! },
          cmp: { x: solution[2]!, y: solution[3]! },
        }
      : null;
  };
}
