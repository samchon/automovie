/**
 * The stages of `prepareHumanSkinArchive.ts` that the cache host may keep.
 *
 * The host reads each stage's own code from here. The preparation names the same
 * stage where it runs it.
 */
export { prepareHumanSkinSurface as surface } from "../internal/model/prepareHumanSkinSurface";
export { bindHumanBodySkin as body } from "../internal/skin-weights/bindHumanBodySkin";
export { prepareHumanFaceSkin as face } from "../internal/skin-rig/prepareHumanFaceSkin";
export { prepareHumanImplicitContact as contact } from "../internal/self-contact/prepareHumanImplicitContact";
