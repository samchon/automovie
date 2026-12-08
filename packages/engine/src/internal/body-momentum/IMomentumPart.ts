import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/*
 * One model segment's rigid part under posed bones.
 */
export type IMomentumPart = (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieCombinePhysicalMassProperties.IPart;
