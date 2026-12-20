import type { ILimbAim } from "./ILimbAim";
import type { ILimbFailure } from "./ILimbFailure";
import type { ILimbTarget } from "./ILimbTarget";

export interface ILimbAimer {
  readonly success: true;
  solve(target: ILimbTarget): ILimbAim | ILimbFailure;
}
