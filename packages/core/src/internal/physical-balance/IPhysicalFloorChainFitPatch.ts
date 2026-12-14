import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * One contact patch and its shape bounds, if the profile declares it.
 */
export interface IPhysicalFloorChainFitPatch {
  bone: string;
  shapes: readonly ((pose: IAutoMovieRigidTransform) => number)[] | undefined;
}
