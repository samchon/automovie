import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanGraspTarget } from "./HumanGraspTarget";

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

/*
 * The existing target fields a hand placement actually consumes.
 */
export type IHumanGraspFrame = Pick<IAutoMovieMotionHumanGrasp.ITarget, Frame>;

/*
 * A prop affordance as a target at a film time, from its displayed frame. The
 * subject and the affordance are resolved to their records here, once.
 * Parameter context: The action's context.
 * Parameter subject: The prop.
 * Parameter id: The affordance id.
 * Returns: The target's reader, at a film time. It refuses when the prop declares
 * no such affordance or no colliders.
 */
export function prepareHumanGraspTarget(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  subject: string,
  id: string,
): (t: number) => IAutoMovieMotionHumanGrasp.ITarget {
  const prop: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const target: ReturnType<typeof HumanGraspTarget> = HumanGraspTarget(
    prop.prop,
    id,
  );
  return (t: number): IAutoMovieMotionHumanGrasp.ITarget =>
    target.at(prop.frame(t));
}

/*
 * The turns a grasp's search tries by default, degrees: a quarter turn either
 * way in steps of 15.
 */
export const HUMAN_GRASP_TURNS: readonly number[] = Array.from(
  { length: 13 },
  (_: unknown, i: number): number => -90 + 15 * i,
);

/*
 * The interval colliders cover along an axis: the lowest and highest
 * projections of their union onto it, so an object's middle along the
 * vertical is the mean of the two.
 * Parameter axis: A unit direction.
 * Returns: The reader of the low and high projections, metres along the axis
 * from the world origin, at the placed colliders.
 */
export function prepareHumanGraspSpan(
  axis: IAutoMovieVector3,
): (
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
) => readonly [number, number] {
  return (
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  ): readonly [number, number] => {
    let lo: number = Infinity;
    let hi: number = -Infinity;
    for (const c of colliders) {
      const [low, high]: readonly [number, number] =
        AutoMovieEnginePhysics.preparePhysicalShapeSpan(c.shape)(c.frame, axis);
      lo = Math.min(lo, low);
      hi = Math.max(hi, high);
    }
    return [lo, hi];
  };
}

/*
 * The alternatives of `Frame`'s site.
 */
type Frame = "point" | "approach" | "axis" | "width";
