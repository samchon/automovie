/**
 * One of a hand's 15 finger joints: the name `AutoMovieHumanoidBone` gives it
 * after `left` or `right`.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type AutoMovieMotionHumanFingerJoint =
  | "ThumbMetacarpal"
  | "ThumbProximal"
  | "ThumbDistal"
  | "IndexProximal"
  | "IndexIntermediate"
  | "IndexDistal"
  | "MiddleProximal"
  | "MiddleIntermediate"
  | "MiddleDistal"
  | "RingProximal"
  | "RingIntermediate"
  | "RingDistal"
  | "LittleProximal"
  | "LittleIntermediate"
  | "LittleDistal";
