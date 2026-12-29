/**
 * What the coordinates of a rig may be, and which of them follow others.
 *
 * Every answer is a number for any finite values of the coordinates, also outside of their
 * ranges, and every slope is the derivative of the value beside it. A coordinate without a range
 * has the infinite bounds that it states.
 *
 * @module
 */
export type { IBorderRoom } from "../internal/rig-room/IBorderRoom";
export type { IBoundAxisReach } from "../internal/rig-room/IBoundAxisReach";
export type { INextTieChange } from "../internal/rig-room/INextTieChange";
export type { IRigFollow } from "../internal/rig-room/IRigFollow";
export type { IRigFollowBounds } from "../internal/rig-room/IRigFollowBounds";
export type { IRigRoom } from "../internal/rig-room/IRigRoom";
export type { ISwingBounds } from "../internal/rig-room/ISwingBounds";
export type { ISwingShare } from "../internal/rig-room/ISwingShare";
export type { ITieMovement } from "../internal/rig-room/ITieMovement";
export type { ITieState } from "../internal/rig-room/ITieState";
export type { ITwistRoom } from "../internal/rig-room/ITwistRoom";
export type { RigCoupling } from "../internal/rig-room/RigCoupling";
export { borderAround } from "../internal/rig-room/borderAround";
export { boundSum } from "../internal/rig-room/boundSum";
export { boundTwoLinkAxisReach } from "../internal/rig-room/boundTwoLinkAxisReach";
export { boundsOf } from "../internal/rig-room/boundsOf";
export { carryTies } from "../internal/rig-room/carryTies";
export { coordinatesOf } from "../internal/rig-room/coordinatesOf";
export { engageTies } from "../internal/rig-room/engageTies";
export { followerOf } from "../internal/rig-room/followerOf";
export { followersOf } from "../internal/rig-room/followersOf";
export { holdSwing } from "../internal/rig-room/holdSwing";
export { leadersOf } from "../internal/rig-room/leadersOf";
export { nextTieChange } from "../internal/rig-room/nextTieChange";
export { roomOf } from "../internal/rig-room/roomOf";
export { slackOf } from "../internal/rig-room/slackOf";
export { strengthOf } from "../internal/rig-room/strengthOf";
export { sumOf } from "../internal/rig-room/sumOf";
export { swingOf } from "../internal/rig-room/swingOf";
export { twistRoom } from "../internal/rig-room/twistRoom";
export { widestSwing } from "../internal/rig-room/widestSwing";
