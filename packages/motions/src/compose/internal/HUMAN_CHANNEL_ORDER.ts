import type { AutoMovieMotionHumanChannel as AutoMovieMotionHumanChannelContract } from "@automovie/interface";

/*
 * Channel ordering, bone ownership and posture merging for the canonical
 * channel vocabulary. ORDER is constrained by the interface union. The readers
 * below use this order and ownership partition when composing primitives,
 * including individual-digit claims.
 */
/*
 * The order channels are written in: the body is placed first and the arms
 * last, so a primitive reads every part its own part hangs from as the action
 * already placed it. The hands' fingers come before the arms although they
 * hang from them: an arm's goal lays a surface of the hand (the palm, a
 * fingertip, the fist) on its target, and the arm's fit reads that surface
 * with the fingers as their own primitive shapes them, while a finger's
 * angles read nothing of the arm. The channels as data, checked against the
 * canonical union.
 */
export const HUMAN_CHANNEL_ORDER = [
  "root",
  "trunk",
  "head",
  "leftLeg",
  "rightLeg",
  "leftHand",
  "rightHand",
  "leftArm",
  "rightArm",
] as const satisfies readonly NonNullable<AutoMovieMotionHumanChannelContract>[];
