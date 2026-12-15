import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCorePhysicalBalance } from "../../physics/dynamics/AutoMovieCorePhysicalBalance";
import { preparePhysicalStanceSupportShrink } from "../physical-stance/preparePhysicalStanceSupportShrink";

export function preparePhysicalBalanceHeld(
  scope: Pick<AutoMovieCorePhysicalBalance.IAssessment, "inset">,
): (outline: IAutoMovieVector3[]) => IAutoMovieVector3[] {
  if (scope.inset <= 0)
    return (outline: IAutoMovieVector3[]): IAutoMovieVector3[] => outline;
  return preparePhysicalStanceSupportShrink(scope.inset);
}
