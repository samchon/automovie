import type { IBorderRoom as internalIBorderRoom } from "../internal/rig-room/IBorderRoom";
import type { INextTieChange as internalINextTieChange } from "../internal/rig-room/INextTieChange";
import type { IRigFollow as internalIRigFollow } from "../internal/rig-room/IRigFollow";
import type { IRigFollowBounds as internalIRigFollowBounds } from "../internal/rig-room/IRigFollowBounds";
import type { IRigRoom as internalIRigRoom } from "../internal/rig-room/IRigRoom";
import type { ISwingBounds as internalISwingBounds } from "../internal/rig-room/ISwingBounds";
import type { ISwingShare as internalISwingShare } from "../internal/rig-room/ISwingShare";
import type { ITieState as internalITieState } from "../internal/rig-room/ITieState";
import type { RigCoupling as internalRigCoupling } from "../internal/rig-room/RigCoupling";
import { borderAround as internalBorderAround } from "../internal/rig-room/borderAround";
import { boundSum as internalBoundSum } from "../internal/rig-room/boundSum";
import { boundsOf as internalBoundsOf } from "../internal/rig-room/boundsOf";
import { carryTies as internalCarryTies } from "../internal/rig-room/carryTies";
import { coordinatesOf as internalCoordinatesOf } from "../internal/rig-room/coordinatesOf";
import { engageTies as internalEngageTies } from "../internal/rig-room/engageTies";
import { followerOf as internalFollowerOf } from "../internal/rig-room/followerOf";
import { followersOf as internalFollowersOf } from "../internal/rig-room/followersOf";
import { holdSwing as internalHoldSwing } from "../internal/rig-room/holdSwing";
import { leadersOf as internalLeadersOf } from "../internal/rig-room/leadersOf";
import { nextTieChange as internalNextTieChange } from "../internal/rig-room/nextTieChange";
import { roomOf as internalRoomOf } from "../internal/rig-room/roomOf";
import { slackOf as internalSlackOf } from "../internal/rig-room/slackOf";
import { strengthOf as internalStrengthOf } from "../internal/rig-room/strengthOf";
import { sumOf as internalSumOf } from "../internal/rig-room/sumOf";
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
  export type INextTieChange = internalINextTieChange;
  export type IRigFollow = internalIRigFollow;
  export type IRigFollowBounds = internalIRigFollowBounds;
  export type IRigRoom = internalIRigRoom;
  export type ISwingBounds = internalISwingBounds;
  export type ISwingShare = internalISwingShare;
  export type ITieState = internalITieState;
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
  /** The value of a sum with its slopes, whatever its terms are. */
  export const sumOf = internalSumOf;
  /** Bound that value over a box of its coordinates. */
  export const boundSum = internalBoundSum;
  /** List the coordinates that a sum reads, each once. */
  export const coordinatesOf = internalCoordinatesOf;
  /** The slack that a tie bounds. */
  export const slackOf = internalSlackOf;
  /** Give what each coupling remembers at an instant from what it remembered before. */
  export const carryTies = internalCarryTies;
  /** Give the rig with plain couplings alone, as it is while its ties keep their states. */
  export const engageTies = internalEngageTies;
  /** Find the next second at which a movement makes a tie engage, let go or turn back. */
  export const nextTieChange = internalNextTieChange;
}
