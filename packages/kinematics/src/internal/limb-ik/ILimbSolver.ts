import type { ILimbCandidate } from "./ILimbCandidate";
import type { ILimbFailure } from "./ILimbFailure";
import type { ILimbTarget } from "./ILimbTarget";

export interface ILimbSolver {
  readonly success: true;
  readonly minimum: number;
  readonly maximum: number;
  solve(target: ILimbTarget): ILimbCandidate | ILimbFailure;
}
