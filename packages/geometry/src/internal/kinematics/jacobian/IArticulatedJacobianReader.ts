import type { IArticulatedJacobianEvaluation } from "./IArticulatedJacobianEvaluation";
import type { IArticulatedJacobianPoseInput } from "./IArticulatedJacobianPoseInput";

/** Reusable analytic articulated Jacobian evaluator bound once to a rig. */
export interface IArticulatedJacobianReader {
  readonly variableCount: number;
  evaluate(
    input: IArticulatedJacobianPoseInput,
  ): IArticulatedJacobianEvaluation;
}
