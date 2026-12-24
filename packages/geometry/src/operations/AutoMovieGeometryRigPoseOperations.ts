/**
 * Poses of a rig: what its coordinates are, where its links stand and what is read of them.
 *
 * Any rig is taken, with any names. Nothing here depends on what kind of body it is.
 *
 * @module
 */
export type { INumberedRig } from "../internal/rig-pose/INumberedRig";
export type { IPosedRig } from "../internal/rig-pose/IPosedRig";
export type { IRigPoseFault } from "../internal/rig-pose/IRigPoseFault";
export type { IRigPoser } from "../internal/rig-pose/IRigPoser";
export { checkRigPose } from "../internal/rig-pose/checkRigPose";
export { findRigNumber } from "../internal/rig-pose/findRigNumber";
export { linkBones } from "../internal/rig-pose/linkBones";
export { linkPlace } from "../internal/rig-pose/linkPlace";
export { linkTurn } from "../internal/rig-pose/linkTurn";
export { numberRig } from "../internal/rig-pose/numberRig";
export { placeLinks } from "../internal/rig-pose/placeLinks";
export { prepareRigFollowing } from "../internal/rig-pose/prepareRigFollowing";
export { prepareRigPoser } from "../internal/rig-pose/prepareRigPoser";
export { prepareShapeWeights } from "../internal/rig-pose/prepareShapeWeights";
export { readAxisTurns } from "../internal/rig-pose/readAxisTurns";
export { readJointValues } from "../internal/rig-pose/readJointValues";
export { settleRigValues } from "../internal/rig-pose/settleRigValues";
