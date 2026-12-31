/**
 * Poses of a rig: what its coordinates are, where its links stand and what is read of them.
 *
 * Any rig is taken, with any names. Nothing here depends on what kind of body it is.
 *
 * @module
 */
export type { INumberedRig } from "../internal/rig-pose/INumberedRig";
export type { IPosedRig } from "../internal/rig-pose/IPosedRig";
export type { IPreparedRigPoser } from "../internal/rig-pose/IPreparedRigPoser";
export type { IRigDependency } from "../internal/rig-pose/IRigDependency";
export type { IRigFollowers } from "../internal/rig-pose/IRigFollowers";
export type { IRigPoseFault } from "../internal/rig-pose/IRigPoseFault";
export type { IRigPoseInspection } from "../internal/rig-pose/IRigPoseInspection";
export type { IRigPoser } from "../internal/rig-pose/IRigPoser";
export type { IRigValueReader } from "../internal/rig-pose/IRigValueReader";
export type { IWholeRig } from "../internal/rig-pose/IWholeRig";
export { checkRigPose } from "../internal/rig-pose/checkRigPose";
export { findRigNumber } from "../internal/rig-pose/findRigNumber";
export { linkBones } from "../internal/rig-pose/linkBones";
export { linkPlace } from "../internal/rig-pose/linkPlace";
export { linkTurn } from "../internal/rig-pose/linkTurn";
export { listPureFollowers } from "../internal/rig-pose/listPureFollowers";
export { listRigFollowers } from "../internal/rig-pose/listRigFollowers";
export { matchRigs } from "../internal/rig-pose/matchRigs";
export { numberRig } from "../internal/rig-pose/numberRig";
export { pickRows } from "../internal/rig-pose/pickRows";
export { placeLinks } from "../internal/rig-pose/placeLinks";
export { prepareJointValues } from "../internal/rig-pose/prepareJointValues";
export { prepareRigFollowing } from "../internal/rig-pose/prepareRigFollowing";
export { prepareRigFollowingDemand } from "../internal/rig-pose/prepareRigFollowingDemand";
export { prepareRigNumbers } from "../internal/rig-pose/prepareRigNumbers";
export { prepareRigPoser } from "../internal/rig-pose/prepareRigPoser";
export { prepareSharedWeights } from "../internal/rig-pose/prepareSharedWeights";
export { prepareShapeWeights } from "../internal/rig-pose/prepareShapeWeights";
export { prepareWholeRig } from "../internal/rig-pose/prepareWholeRig";
export { readAxisTurns } from "../internal/rig-pose/readAxisTurns";
export { settleRigValues } from "../internal/rig-pose/settleRigValues";
