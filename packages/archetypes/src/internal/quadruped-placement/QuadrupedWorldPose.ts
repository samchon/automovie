import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { prepareQuadrupedFrames } from "./prepareQuadrupedFrames";

/*
 * A quadruped's displayed pose as a world root frame and parent-local bone
 * rotations, the form an inertialized cut between two of its performances is
 * blended in.
 *
 * A performance of the shared quadruped body poses its 21 bars about fixed
 * parent-local attachments (`AutoMovieArchetypeQuadrupedSkeleton`), so its pose
 * at one second is the trunk's world frame and each bone's rotation relative to
 * its parent. `read` takes that pose from any emitted model and its placement;
 * `emit` lays a pose back onto the source animal through the same carriers,
 * under a chosen placement. `capture` binds the transitions between the two
 * performances using the engine's world-frame and local rotation
 * inertialization. The cuts keep the full bounded follow-through.
 * Parameter animal: The source animal in its neutral pose, never changed.
 * Parameter carriers: The bone carrying each non-bone part and each contact, as
 * `QuadrupedCarriage.of` gives them.
 * Returns: The prepared reader, emitter and blender.
 * When the animal lacks a bar of the shared quadruped
 * body.
 */
export function QuadrupedWorldPose<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  carriers: QuadrupedWorldPose.ICarriers,
): QuadrupedWorldPose.IPrepared<Id, D> {
  const framesOf: ReturnType<typeof prepareQuadrupedFrames> =
    prepareQuadrupedFrames(animal, AutoMovieArchetypeQuadrupedSkeleton.BONES);
  const rig: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> =
    AutoMovieArchetypeQuadrupedSkeleton.prepareOf(animal)(animal);
  const neutral: readonly (IAutoMovieTransform | undefined)[] =
    AutoMovieEngineKinematics.prepareArticulatedRig(rig).demand().read();
  const bones: readonly QuadrupedWorldPose.ILink[] = rig.bones.map(
    (
      bone: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone>["bones"][number],
    ): QuadrupedWorldPose.ILink => ({
      bone: bone.bone,
      parent: bone.parent,
      attachment: { ...bone.rest.translation },
    }),
  );
  const joints: readonly IRotationRead[] = bones.flatMap(
    ({ bone, parent }: QuadrupedWorldPose.ILink): IRotationRead[] =>
      parent === null
        ? []
        : [
            {
              index: AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone],
              parent: AutoMovieArchetypeQuadrupedSkeleton.INDEX[parent],
            },
          ],
  );
  return { neutral, read, emit, capture };

  /*
   * The trunk's world frame and every bone's rotation relative to its parent.
   */
  function read(
    model: AutoMovieArchetype<Id, D>,
    placement: IAutoMovieTransform,
  ): QuadrupedWorldPose.IPose {
    const frames: readonly IAutoMovieTransform[] = framesOf(model);
    const local: IAutoMovieQuaternion[] = [];
    for (const { index, parent } of joints)
      local[index] = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(frames[parent]!.rotation),
        frames[index]!.rotation,
      );
    return {
      root: AutoMovieArchetypeFrame.compose(
        placement,
        frames[AutoMovieArchetypeQuadrupedSkeleton.INDEX.trunk]!,
      ),
      local,
    };
  }

  /*
   * Lay a world pose on the source animal under a placement.
   */
  function emit(
    pose: QuadrupedWorldPose.IPose,
    placement: IAutoMovieTransform,
  ): AutoMovieArchetype<Id, D> {
    return AutoMovieArchetypeQuadrupedSkeleton.apply(
      animal,
      neutral,
      QuadrupedWorldPose.frames(bones, pose, placement),
      carriers.parts,
      carriers.contacts,
    );
  }

  /*
   * Bind the two frames at the cut and their one-sided samples. Reading the
   * transition needs only the incoming pose at the requested second.
   */
  function capture(
    source: QuadrupedWorldPose.IPose,
    sourceBefore: QuadrupedWorldPose.IPose,
    target: QuadrupedWorldPose.IPose,
    targetAfter: QuadrupedWorldPose.IPose,
    step: number,
    duration: number,
  ): (
    elapsed: number,
    pose: QuadrupedWorldPose.IPose,
  ) => QuadrupedWorldPose.IPose {
    const root: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareInertialTransform
    > = AutoMovieEngineMotionSampling.prepareInertialTransform(
      [sourceBefore.root, source.root],
      [target.root, targetAfter.root],
      step,
      duration,
      true,
    );
    const rotations: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareInertialRotation
    >[] = [];
    source.local.forEach(
      (rotation: IAutoMovieQuaternion | undefined, k: number): void => {
        if (rotation === undefined) return;
        rotations[k] = AutoMovieEngineMotionSampling.prepareInertialRotation(
          [sourceBefore.local[k]!, rotation],
          [target.local[k]!, targetAfter.local[k]!],
          step,
          duration,
          true,
        );
      },
    );
    return (
      elapsed: number,
      pose: QuadrupedWorldPose.IPose,
    ): QuadrupedWorldPose.IPose => {
      const local: IAutoMovieQuaternion[] = [];
      pose.local.forEach(
        (rotation: IAutoMovieQuaternion | undefined, k: number): void => {
          if (rotation === undefined) return;
          local[k] = rotations[k]?.(elapsed, rotation) ?? rotation;
        },
      );
      return { root: root(elapsed, pose.root), local };
    };
  }
}

interface IRotationRead {
  index: number;
  parent: number;
}

/*
 * Types and the forward kinematics of QuadrupedWorldPose.
 */
export namespace QuadrupedWorldPose {
  /*
   * The bone carrying each non-bone part and each contact.
   */
  export interface ICarriers {
    /*
     * Carrier bone of each part at its place; none for a bone part.
     */
    parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[];

    /*
     * Carrier bone of each contact at its place.
     */
    contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[];
  }

  /*
   * A bone, its parent and its fixed attachment in the parent's frame, metres.
   */
  export interface ILink {
    /*
     * The bone.
     */
    bone: AutoMovieArchetypeQuadrupedBody.Bone;

    /*
     * Its parent, null for the trunk.
     */
    parent: AutoMovieArchetypeQuadrupedBody.Bone | null;

    /*
     * Its joint origin in the parent's frame, metres.
     */
    attachment: IAutoMovieVector3;
  }

  /*
   * A displayed pose: the trunk's world frame and each other bone's rotation
   * relative to its parent.
   */
  export interface IPose {
    /*
     * The trunk's joint frame in the world, metres, unit scale.
     */
    root: IAutoMovieTransform;

    /*
     * Each non-trunk bone's rotation in its parent's frame, at its bone's place
     * in AutoMovieArchetypeQuadrupedSkeleton.BONES.
     */
    local: readonly (IAutoMovieQuaternion | undefined)[];
  }

  /*
   * The prepared operations over one source animal.
   */
  export interface IPrepared<Id extends string, D extends string> {
    /*
     * The source's neutral model-space bone frames, each at its bone's place in
     * AutoMovieArchetypeQuadrupedSkeleton.BONES.
     */
    neutral: readonly (IAutoMovieTransform | undefined)[];

    /*
     * The world pose of an emitted model of this animal under its placement.
     */
    read: (
      model: AutoMovieArchetype<Id, D>,
      placement: IAutoMovieTransform,
    ) => IPose;

    /*
     * The source animal laid in a world pose, in the model space of a
     * placement.
     */
    emit: (
      pose: IPose,
      placement: IAutoMovieTransform,
    ) => AutoMovieArchetype<Id, D>;

    /*
     * Apply the prepared cut over its duration, carrying the one-sided rates
     * sampled at the common difference step on each side of the cut.
     */
    capture: (
      source: IPose,
      sourceBefore: IPose,
      target: IPose,
      targetAfter: IPose,
      step: number,
      duration: number,
    ) => (elapsed: number, pose: IPose) => IPose;
  }

  /*
   * A placement carried across a cut from one root convention to another:
   * `from` at the cut's start to `to` at its end by minimum jerk, so the root
   * and its velocity stay continuous; a pose emitted in world space displays
   * the same under either.
   * Returns: The reader of the placement the cut leaves, at this second, the
   * placement the cut reaches, at this second, and the cut's elapsed share,
   * clamped to [0, 1]: the carried placement.
   */
  export function prepareBridge(): (
    from: IAutoMovieTransform,
    to: IAutoMovieTransform,
    share: number,
  ) => IAutoMovieTransform {
    const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (
      from: IAutoMovieTransform,
      to: IAutoMovieTransform,
      share: number,
    ): IAutoMovieTransform => {
      const u: number = eased(Math.min(1, Math.max(0, share)));
      return {
        translation: AutoMovieEngineVector3.prepareLerp(
          from.translation,
          to.translation,
        )(u),
        rotation: AutoMovieEngineQuaternion.prepareSlerp(
          from.rotation,
          to.rotation,
        )(u),
        scale: { ...to.scale },
      };
    };
  }
  /*
   * Model-space bone frames of a world pose under a placement, parents first.
   * Parameter links: The bones in parent-first order with their attachments.
   * Parameter pose: The world pose.
   * Parameter placement: The placement whose model space the frames are in.
   * Returns: Every bone's model-space joint frame, at its place in
   * AutoMovieArchetypeQuadrupedSkeleton.BONES.
   */
  export function frames(
    links: readonly ILink[],
    pose: IPose,
    placement: IAutoMovieTransform,
  ): IAutoMovieTransform[] {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      placement.rotation,
    );
    const result: IAutoMovieTransform[] = [];
    for (const link of links) {
      if (link.parent === null) {
        result[AutoMovieArchetypeQuadrupedSkeleton.INDEX[link.bone]] = {
          translation: AutoMovieEngineQuaternion.rotateVector(
            inverse,
            AutoMovieEngineVector3.subtract(
              pose.root.translation,
              placement.translation,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            inverse,
            pose.root.rotation,
          ),
          scale: { ...pose.root.scale },
        };
        continue;
      }
      const parent: IAutoMovieTransform = result[AutoMovieArchetypeQuadrupedSkeleton.INDEX[link.parent]]!;
      result[AutoMovieArchetypeQuadrupedSkeleton.INDEX[link.bone]] = {
        translation: AutoMovieEngineVector3.add(
          parent.translation,
          AutoMovieEngineQuaternion.rotateVector(
            parent.rotation,
            link.attachment,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          parent.rotation,
          pose.local[AutoMovieArchetypeQuadrupedSkeleton.INDEX[link.bone]]!,
        ),
        scale: { ...AutoMovieArchetypeFrame.UNIT },
      };
    }
    return result;
  }
}
