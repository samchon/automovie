/**
 * The laws that a pose moves the rest points of a skin by: how far each fold works, which one works
 * a point in a pass, and the limited way back through a blend.
 *
 * @module
 */
export { foldBell } from "../internal/skinning/foldBell";
export { pickWorkingFold } from "../internal/skinning/pickWorkingFold";
export { prepareSkinFoldGains } from "../internal/skinning/prepareSkinFoldGains";
export { restoreSkinOffset } from "../internal/skinning/restoreSkinOffset";
