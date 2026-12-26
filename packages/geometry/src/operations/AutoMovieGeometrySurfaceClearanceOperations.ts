/**
 * Convex-solid and cylinder outside-distance queries and drawn/skinned surface clearance
 * measurements against rig link solids.
 *
 * @module
 */
export type { IOutsideSolid } from "../internal/surface-clearance/IOutsideSolid";
export type { ISkinClearance } from "../internal/surface-clearance/ISkinClearance";
export { contactFacePatch } from "../internal/surface-clearance/contactFacePatch";
export { linkSolids } from "../internal/surface-clearance/linkSolids";
export { measureDrawnClearance } from "../internal/surface-clearance/measureDrawnClearance";
export { partOutside } from "../internal/surface-clearance/partOutside";
export { prepareOutside } from "../internal/surface-clearance/prepareOutside";
export { skinDrawn } from "../internal/surface-clearance/skinDrawn";
