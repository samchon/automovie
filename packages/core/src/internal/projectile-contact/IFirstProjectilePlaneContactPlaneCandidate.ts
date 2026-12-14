import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

import type { IFirstProjectilePlaneContactPlaneCrossing } from "./IFirstProjectilePlaneContactPlaneCrossing";
import type { IFirstProjectilePlaneContactPlaneGap } from "./IFirstProjectilePlaneContactPlaneGap";

export interface IFirstProjectilePlaneContactPlaneCandidate extends IFirstProjectilePlaneContactPlaneCrossing {
  readonly slot: number;
  readonly id: string;
  readonly plane: IAutoMovieProjectileFirstContact.IPlane;
  readonly gap: IFirstProjectilePlaneContactPlaneGap;
}
