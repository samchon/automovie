import { prepareHelperDriverWeights as internalPrepareHelperDriverWeights } from "../internal/helper-joints/prepareHelperDriverWeights";
import { BONE_COUNT as internalBONE_COUNT } from "../internal/skeleton-bones/BONE_COUNT";
import { BONE_INDEX as internalBONE_INDEX } from "../internal/skeleton-bones/BONE_INDEX";
import { BONE_NAMES as internalBONE_NAMES } from "../internal/skeleton-bones/BONE_NAMES";
import { HIPS_BONE_INDEX as internalHIPS_BONE_INDEX } from "../internal/skeleton-bones/HIPS_BONE_INDEX";

/** Shared skeleton bones operations. */
export namespace AutoMovieGeometrySkeletonBonesOperations {
  export const BONE_COUNT = internalBONE_COUNT;
  export const BONE_INDEX = internalBONE_INDEX;
  export const BONE_NAMES = internalBONE_NAMES;
  export const HIPS_BONE_INDEX = internalHIPS_BONE_INDEX;
  export const prepareHelperDriverWeights = internalPrepareHelperDriverWeights;
}
