import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import { preparePhysicalStanceSupportShrink } from "../physical-stance/preparePhysicalStanceSupportShrink";

export function preparePhysicalBalanceHeld(
  scope: Pick<AutoMovieEnginePhysicalBalance.IAssessment, "inset">,
): (outline: IAutoMovieVector3[]) => IAutoMovieVector3[] {
  if (scope.inset <= 0)
    return (outline: IAutoMovieVector3[]): IAutoMovieVector3[] => outline;
  return preparePhysicalStanceSupportShrink(scope.inset);
}
