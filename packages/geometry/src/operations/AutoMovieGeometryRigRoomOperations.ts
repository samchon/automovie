import type { IBorderRoom as internalIBorderRoom } from "../internal/rig-room/IBorderRoom";
import type { IRigFollow as internalIRigFollow } from "../internal/rig-room/IRigFollow";
import type { IRigFollowBounds as internalIRigFollowBounds } from "../internal/rig-room/IRigFollowBounds";
import type { IRigRoom as internalIRigRoom } from "../internal/rig-room/IRigRoom";
import type { ISwingBounds as internalISwingBounds } from "../internal/rig-room/ISwingBounds";
import type { ISwingShare as internalISwingShare } from "../internal/rig-room/ISwingShare";
import type { RigCoupling as internalRigCoupling } from "../internal/rig-room/RigCoupling";
import { borderAround as internalBorderAround } from "../internal/rig-room/borderAround";
import { boundsOf as internalBoundsOf } from "../internal/rig-room/boundsOf";
import { followerOf as internalFollowerOf } from "../internal/rig-room/followerOf";
import { followersOf as internalFollowersOf } from "../internal/rig-room/followersOf";
import { holdSwing as internalHoldSwing } from "../internal/rig-room/holdSwing";
import { leadersOf as internalLeadersOf } from "../internal/rig-room/leadersOf";
import { roomOf as internalRoomOf } from "../internal/rig-room/roomOf";
import { strengthOf as internalStrengthOf } from "../internal/rig-room/strengthOf";
import { swingOf as internalSwingOf } from "../internal/rig-room/swingOf";
import { widestSwing as internalWidestSwing } from "../internal/rig-room/widestSwing";

/**
 * What the coordinates of a rig may be, and which of them follow others.
 *
 * Every answer is a number for any finite values of the coordinates, also outside of their
 * ranges, and every slope is the derivative of the value beside it. A coordinate without a range
 * has the infinite bounds that it states.
 */
export namespace AutoMovieGeometryRigRoomOperations {
  export type IBorderRoom = internalIBorderRoom;
  export type IRigFollow = internalIRigFollow;
  export type IRigFollowBounds = internalIRigFollowBounds;
  export type IRigRoom = internalIRigRoom;
  export type ISwingBounds = internalISwingBounds;
  export type ISwingShare = internalISwingShare;
  export type RigCoupling = internalRigCoupling;
  /** What a coordinate may be at one pose, with the slopes of both bounds and what gives them. */
  export const roomOf = internalRoomOf;
  /** How far a swing lies on the way to the border of its ball. */
  export const swingOf = internalSwingOf;
  /** Bound what a measured border allows to all swings near one. */
  export const borderAround = internalBorderAround;
  /** Bring a swing back onto the border of its ball. */
  export const holdSwing = internalHoldSwing;
  /** An angle that no swing of a ball exceeds. */
  export const widestSwing = internalWidestSwing;
  /** The greatest moment or force of a coordinate at a value and a speed, in one direction. */
  export const strengthOf = internalStrengthOf;
  /** List the coordinates whose value a coupling can give. */
  export const followersOf = internalFollowersOf;
  /** List the coordinates from which it gives one of them. */
  export const leadersOf = internalLeadersOf;
  /** The value that a coupling gives, with its slopes. */
  export const followerOf = internalFollowerOf;
  /** Bound that value over a box of the leaders. */
  export const boundsOf = internalBoundsOf;
}
