import { validateTextureAssets as internalValidateTextureAssets } from "../internal/model-validation/validateTextureAssets";
import { validateTextureScale as internalValidateTextureScale } from "../internal/model-validation/validateTextureScale";
import { validateDeclaredReferences as internalValidateDeclaredReferences } from "../internal/model-validation/validateDeclaredReferences";
import { isMaterialExtension as internalIsMaterialExtension } from "../internal/model-validation/isMaterialExtension";
import { validateTransformScalars as internalValidateTransformScalars } from "../internal/model-validation/validateTransformScalars";
import { validateUniqueValues as internalValidateUniqueValues } from "../internal/model-validation/validateUniqueValues";
import { validateVisemeJoints as internalValidateVisemeJoints } from "../internal/model-validation/validateVisemeJoints";
import { MAX_TEXTURE_EDGE as internalMAX_TEXTURE_EDGE } from "../internal/model-validation/MAX_TEXTURE_EDGE";
import { validateProfileCapabilities as internalValidateProfileCapabilities } from "../internal/model-validation/validateProfileCapabilities";
import { validateSkeletonHelpers as internalValidateSkeletonHelpers } from "../internal/model-validation/validateSkeletonHelpers";
import { validateModel as internalValidateModel } from "../internal/model-validation/validateModel";
import { readImageFacts as internalReadImageFacts } from "../internal/model-validation/readImageFacts";
import { affordanceLeadingTravel as internalAffordanceLeadingTravel } from "../internal/affordance-admission/affordanceLeadingTravel";
import { validateExpressionJoints as internalValidateExpressionJoints } from "../internal/model-validation/validateExpressionJoints";
import { VISEMES as internalVISEMES } from "../internal/dialogue-visemes/VISEMES";
import { validateAffordance as internalValidateAffordance } from "../internal/affordance-admission/validateAffordance";
import { materialTextureSlots as internalMaterialTextureSlots } from "../internal/model-validation/materialTextureSlots";

/** Shared model validation operations. */
export namespace AutoMovieGeometryModelValidationOperations {
  export const validateTextureAssets = internalValidateTextureAssets;
  export const validateTextureScale = internalValidateTextureScale;
  export const validateDeclaredReferences = internalValidateDeclaredReferences;
  export const isMaterialExtension = internalIsMaterialExtension;
  export const materialTextureSlots = internalMaterialTextureSlots;
  export const validateAffordance = internalValidateAffordance;
  export const VISEMES = internalVISEMES;
  export const validateExpressionJoints = internalValidateExpressionJoints;
  export const affordanceLeadingTravel = internalAffordanceLeadingTravel;
  export const readImageFacts = internalReadImageFacts;
  export const validateModel = internalValidateModel;
  export const validateSkeletonHelpers = internalValidateSkeletonHelpers;
  export const validateProfileCapabilities = internalValidateProfileCapabilities;
  export const MAX_TEXTURE_EDGE = internalMAX_TEXTURE_EDGE;
  export const validateVisemeJoints = internalValidateVisemeJoints;
  export const validateUniqueValues = internalValidateUniqueValues;
  export const validateTransformScalars = internalValidateTransformScalars;
}
