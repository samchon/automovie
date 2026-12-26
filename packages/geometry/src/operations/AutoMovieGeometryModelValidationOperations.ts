/**
 * Shared model validation operations.
 *
 * @module
 */
export type { IMaterialTextureSlot } from "../internal/model-validation/IMaterialTextureSlot";
export type { IValidateTextureScaleProps } from "../internal/model-validation/IValidateTextureScaleProps";
export type { IValidateTransformScalarsProps } from "../internal/model-validation/IValidateTransformScalarsProps";
export type { IViolationAppendRotationSink } from "../internal/validation-diagnostics/IViolationAppendRotationSink";
export { validateAffordance } from "../internal/affordance-admission/validateAffordance";
export { isMaterialExtension } from "../internal/model-validation/isMaterialExtension";
export { materialTextureSlots } from "../internal/model-validation/materialTextureSlots";
export { readImageFacts } from "../internal/model-validation/readImageFacts";
export { validateDeclaredReferences } from "../internal/model-validation/validateDeclaredReferences";
export { validateModel } from "../internal/model-validation/validateModel";
export { validateTextureAssets } from "../internal/model-validation/validateTextureAssets";
export { validateTextureScale } from "../internal/model-validation/validateTextureScale";
export { validateTransformScalars } from "../internal/model-validation/validateTransformScalars";
export { validateUniqueValues } from "../internal/model-validation/validateUniqueValues";
