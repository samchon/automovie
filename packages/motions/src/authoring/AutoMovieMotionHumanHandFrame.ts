import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { HumanHand } from "../posture/internal/HumanHand";
import { preparePoseBones } from "../posture/internal/preparePoseBones";

/**
 * Where a performer's hand surface is on a displayed pose: the world frame of
 * the palm, the grip centre, the fist, the back of the hand, the wrist, or a
 * digit's tip or pad, as a point, an outward normal and a forward.
 *
 * Use it to stage what a hand meets or holds from outside an action law. A
 * prop a passer starts the take holding sits by its size: one the fingers close
 * round (a baseball, a ball for one hand) at the passer's `grip` at 0 s; a
 * ball too large for the fingers to close round (a water-polo ball, a
 * basketball) one radius out along the passer's `palm` normal, so the digits
 * stay outside it. A pass to a receiver's hand aims one ball radius out along
 * the receiver's `palm` normal at the instant of its catch. Inside a law, read
 * targets with `AutoMovieMotionHumanFrame` and let the reach and grip owners
 * place the hand; this reader only reports where a pose already put it.
 *
 * Each surface is the one the motion laws reach with and the take audits
 * measure (`IAutoMovieMotionHumanHand`), so a target staged from it is the
 * target a law's contact meets. The palm, grip, fist and back of the hand ride
 * the hand bone and carry their own forward: the palm's along the fingers, the
 * grip's toward the thumb side, the fist's down; the back of the hand and the
 * wrist take the palm's forward. A digit's tip or pad rides its distal phalanx
 * and takes the palm normal as its forward, so it depends on the hand shape the
 * pose holds.
 *
 * Reading follows how an animation runtime exposes a bone or a socket to its
 * callers: Godot's `Skeleton3D.get_bone_global_pose` returns one bone's pose
 * from the skeleton's current pose, a `BoneAttachment3D` places a socket on it,
 * and Unreal's `USceneComponent::GetSocketTransform` returns a named socket's
 * world transform. A read has no effect on the pose or the performance and
 * keeps nothing between calls, so reads in any order agree.
 *
 * Variation: none; the frame is the pose's.
 *
 * @example
 *   // Stage a ball in the passer's right hand at the start of the take and a
 *   // pass one ball radius out from the receiver's right palm at its block.
 *   const held = AutoMovieMotionHumanHandFrame.prepareAt(
 *     probe,
 *     "passer",
 *     "right",
 *     "grip",
 *   )(0).point;
 *   const palm = AutoMovieMotionHumanHandFrame.prepareAt(
 *     probe,
 *     "receiver",
 *     "right",
 *     "palm",
 *   )(probe.instant({ of: "defend", event: "block" }));
 *   const target = AutoMovieEngineVector3.addScaled(
 *     palm.point,
 *     palm.normal,
 *     radius,
 *   );
 */
export namespace AutoMovieMotionHumanHandFrame {
  /**
   * A hand surface's world frame on a played performance, read at a film
   * second.
   *
   * Use it from outside a law to stage a prop or a target on a performer's
   * hand; on a pose you hold, use `prepareOfPose`, and on resolved bones,
   * `prepareOf`.
   *
   * The body is the performer's own (`performers[i].body`), and the pose is the
   * one the performance displays at `t`, layers and baked simulation
   * windows included (`performance.bones`).
   *
   * Source: as Unreal's `USceneComponent::GetSocketTransform` returns a
   * socket's world transform.
   *
   * @param performance The performance, or any view of it that reads its
   *   performers and their world bones.
   * @param subject The performer.
   * @param side The hand.
   * @param surface The hand surface.
   * @param shape The hand shape the pose holds; it changes only a digit's tip
   *   or pad. `relaxed` when absent.
   * @returns The reader, at a film second `t`: the surface's point in world
   *   metres, its outward unit normal and its unit forward.
   * @throws {Error} When `subject` is not a performer of the performance.
   */
  export function prepareAt(
    performance: Pick<
      IAutoMovieMotionHumanPerformance.IView,
      "performers" | "bones"
    >,
    subject: string,
    side: AutoMovieHumanSide,
    surface: IAutoMovieMotionHumanHand.Surface,
    shape: IAutoMovieMotionHumanHand.Shape = "relaxed",
  ): (t: number) => IAutoMovieMotionHumanHand.IFrame {
    const performer: IAutoMovieMotionHumanPerformer | undefined =
      performance.performers.find(
        (candidate: IAutoMovieMotionHumanPerformer): boolean =>
          candidate.subject === subject,
      );
    if (performer === undefined)
      throw new Error(
        `"${subject}" is not a performer of this performance; read a hand of one of its performers`,
      );
    const frame: ReturnType<typeof prepareOf> = prepareOf(
      performer.body,
      side,
      surface,
      shape,
    );
    const bones: (t: number) => IAutoMovieResolvedBones =
      performance.bones(subject);
    return (t: number): IAutoMovieMotionHumanHand.IFrame => frame(bones(t));
  }

  /**
   * A hand surface's world frame on a body's canonical pose, such as one
   * `performance.pose` returns.
   *
   * Only the bones the surface rides on, and their ancestors, are resolved.
   *
   * Use it on a pose such as `performance.pose` returns; for a played
   * performance at a second, use `prepareAt`. Refusals: none.
   *
   * Source: as Godot's `Skeleton3D.get_bone_global_pose` reads one bone's
   * pose from the skeleton's current pose.
   *
   * @param body The body the pose belongs to.
   * @param side The hand.
   * @param surface The hand surface.
   * @param shape The hand shape the pose holds; it changes only a digit's tip
   *   or pad. `relaxed` when absent.
   * @returns The reader, of a pose in the body's canonical rig: the surface's
   *   point in world metres, its outward unit normal and its unit forward.
   */
  export function prepareOfPose(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    surface: IAutoMovieMotionHumanHand.Surface,
    shape: IAutoMovieMotionHumanHand.Shape = "relaxed",
  ): (pose: IAutoMoviePose) => IAutoMovieMotionHumanHand.IFrame {
    const bones: ReturnType<typeof HumanHand.frameBones> =
      HumanHand.frameBones(body, side, surface);
    const frame: ReturnType<typeof prepareOf> = prepareOf(
      body,
      side,
      surface,
      shape,
    );
    const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      bones,
    );
    return (pose: IAutoMoviePose): IAutoMovieMotionHumanHand.IFrame =>
      frame(posed(pose));
  }

  /**
   * A hand surface's world frame from a body's resolved world bones, such as
   * `performance.bones` returns.
   *
   * Use it when the world bones are already resolved; from a pose, use
   * `prepareOfPose`. Refusals: none.
   *
   * Source: as Godot's `BoneAttachment3D` places a socket on a bone's global
   * pose.
   *
   * @param body The body the bones belong to.
   * @param side The hand.
   * @param surface The hand surface.
   * @param shape The hand shape the pose holds; it changes only a digit's tip
   *   or pad. `relaxed` when absent.
   * @returns The reader, of the pose's resolved world bones, at least the
   *   hand's, and a digit's distal phalanx for its tip or pad: the surface's
   *   point in world metres, its outward unit normal and its unit forward.
   */
  export function prepareOf(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    surface: IAutoMovieMotionHumanHand.Surface,
    shape: IAutoMovieMotionHumanHand.Shape = "relaxed",
  ): (
    bones: readonly (
      | Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">
      | undefined
    )[],
  ) => IAutoMovieMotionHumanHand.IFrame {
    return HumanHand.prepareFrame(body, side, surface, shape);
  }
}
