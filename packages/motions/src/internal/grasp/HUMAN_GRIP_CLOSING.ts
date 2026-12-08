import type {
  AutoMovieGripKind,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

/*
 * A hand closing on an object: which digits close for a grip kind, each digit's
 * phalanges as the body's own colliders, and the finger angles at contact,
 * solved, never authored.
 *
 * Closure is the engine's `AutoMovieEngineKinematicsChains.curlChainUntilContact` (the auto-grasp stopping rule
 * of Miller and Allen 2004, IEEE Robot. Autom. Mag. 11(4):110): the digits
 * named by the grip kind close proximal to distal until each phalanx first
 * touches the object, the four fingers before the thumb so the thumb closes
 * over them as in a power grip (Napier 1956; the Cutkosky and Feix oppositions
 * the grip kinds name):
 *
 * - `power`, `lateral` and `two-hand`: the four fingers, then the thumb;
 * - `hook`: the four fingers, the thumb left relaxed;
 * - `precision`: the thumb, the index and the middle finger, the ring and little
 *   fingers tucked (`TUCKED`).
 *
 * The digits curl one at a time in closing order, each against the object and
 * the phalanges of every digit already closed, so no finger folds through a
 * neighbour; another hand's phalanges (`others`) are obstacles to every digit.
 * The adjacent knuckle capsules keep their anatomical overlap from the neutral
 * hand. A hook that starts obstructed may spread the closing finger within ROM.
 *
 * The curl runs on the hand alone, from its rest or from the open shape a law
 * passes (an offered hand opens its thumb before it closes), with the object
 * carried into the rest hand's frame by the planned grasp (the hand's world
 * wrist and rotation), so the angles depend only on where the object sits in
 * the hand, which a grip keeps fixed, and are computed once per grasp. Each
 * chain reads the profile's phalanx capsules and distal core tip, each phalanx
 * closing at its own capsule's radius, so a proximal phalanx wider than the
 * distal one stops at its own surface. Missing digit capsules are refused
 * rather than replaced with guessed thickness. A power grip on a bar (the
 * capsule the grasp lays its palm on, `barLine`) wraps it along its line
 * across the palm, however obliquely the
 * grasp lays it: each finger closes in the plane square to the bar, its
 * knuckle abducted within its range (`wrapped`), and a thumb that would start
 * inside the bar starts from its base opened (`clearThumb`).
 */

/**
 * The digits that close for each grip kind, in closing order.
 */
export const HUMAN_GRIP_CLOSING: Readonly<
  Record<AutoMovieGripKind, readonly IAutoMovieMotionHumanGrip.Digit[]>
> = {
  power: ["Index", "Middle", "Ring", "Little", "Thumb"],
  lateral: ["Index", "Middle", "Ring", "Little", "Thumb"],
  "two-hand": ["Index", "Middle", "Ring", "Little", "Thumb"],
  hook: ["Index", "Middle", "Ring", "Little"],
  precision: ["Thumb", "Index", "Middle"],
};
