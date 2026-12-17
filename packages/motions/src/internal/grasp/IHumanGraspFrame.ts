import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

/*
 * A prop's grip affordance as a grasp target, and the hand that grasps it:
 * where the grip socket goes, how the hand turns, how wide it opens on the way
 * and how its digits close.
 *
 * The affordance frame follows the one convention of `AutoMovieAffordanceKind`:
 * `+Y` points out of the contact, so the hand arrives along `-Y` with its palm
 * facing into the object, and the wrapped axis runs along `+X`, the thumb side
 * toward `+X`. The grasp lays the hand's grip socket (the centre of a power
 * grip, 25 mm out from the palm) on the affordance point with the socket's palm
 * normal along `-Y` and its thumb-side forward along `+X` (`HumanHand.reach`),
 * which fixes the hand's rotation, and then sets the palm on the grasped part's
 * near surface, half the grasped width back from the affordance point on the
 * part's axis, so a thick part is not entered by a palm placed for the socket's
 * nominal 50 mm handle; the arm is then solved by inverse kinematics to that
 * effector frame, laid on the object's authored grip marker (Tolani, Goswami
 * and Badler 2000, Graphical Models 62(5):353).
 *
 * The grasped width is the affordance's `aperture`, or else the extent along
 * the approach axis of the prop's collider nearest the grip point (the span the
 * closing hand must clear), read from the engine's `preparePhysicalShapeSpan`.
 * `HumanPreshape` opens the hand for it on the way.
 */

/**
 * The existing target fields a hand placement actually consumes.
 */
export type IHumanGraspFrame = Pick<IAutoMovieMotionHumanGrasp.ITarget, Frame> &
  { palmFace?: true };

/**
 * The alternatives of `Frame`'s site.
 */
type Frame = "point" | "approach" | "axis" | "width";
