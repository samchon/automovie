import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import {
  AutoMovieEngineMotionSecondary,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSecondaryChain,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBeneath } from "../../authoring/internal/readHumanBeneath";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { clampPreparedJoint } from "../../perform/internal/clampPreparedJoint";
import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import type { IHumanFollow } from "./IHumanFollow";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";

/*
 * A chain of the body following its driver bone with damped motion, as joint
 * tracks (`AutoMovieMotionHumanSecondary.follow`).
 *
 * The chain's shape on its driver as the window opens is its rest: the root of
 * the first bone and the tip of every bone (the next bone's origin; for the
 * last one the centroid of its children's origins, or the point along its own
 * long axis as far as its offset from its parent) in the driver's frame. The
 * engine's secondary chain (`AutoMovieEngineMotionSecondary`) answers each tip
 * as an exact damped oscillator about that carriage, driven by the driver's
 * motion beneath. Each key's articulation is the swung bone's rotation in its
 * displayed parent's frame with its rest undone, clamped into its range.
 *
 * The driver is read at its knots and the chain at its keys, in preparation
 * alone.
 */
export function prepareHumanFollow(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanFollow,
): IAutoMovieMotionHumanPreparedTrack[] {
  const { from, to }: IHumanFollow["window"] = props.window;
  const opening: IAutoMovieSkeletonPoseResolution.IReading = placed(
    context,
    from,
  );
  const driver: IAutoMovieRigidTransform = frameOf(opening, props.driver);
  const rests: readonly IAutoMovieQuaternion[] = props.chain.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(driver.rotation),
        frameOf(opening, bone).rotation,
      ),
  );
  const chain: IAutoMovieSecondaryChain.IPrepared = prepared(
    context,
    props,
    opening,
    driver,
  );
  const count: number = Math.max(1, Math.ceil((to - from) / STEP));
  const keys: readonly IKey[] = Array.from(
    { length: count + 1 },
    (_unused: unknown, i: number): IKey => {
      const time: number = from + ((to - from) * i) / count;
      return {
        time,
        joints: swung(
          context.body,
          props.chain,
          rests,
          frameOf(placed(context, time), props.driver).rotation,
          chain.sample(time),
        ),
      };
    },
  );
  return props.chain.map(
    (bone: AutoMovieHumanoidBone, b: number): IAutoMovieMotionHumanPreparedTrack =>
      prepareHumanJointTrack({
        ...props.window,
        bone,
        blend: "replace",
        angles: keys.map(
          (key: IKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
            type: "pass",
            time: key.time,
            value: {
              x: key.joints[b]!.flexion ?? 0,
              y: key.joints[b]!.abduction ?? 0,
              z: key.joints[b]!.twist ?? 0,
            },
          }),
        ),
      }),
  );
}

/*
 * The chain's joints at one second.
 */
interface IKey {
  /*
   * The motion's second.
   */
  time: number;

  /*
   * Each bone's record, in chain order.
   */
  joints: readonly IAutoMovieJointPose[];
}

/*
 * The driven chain, its joints in the driver's frame as the window opens.
 */
function prepared(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanFollow,
  opening: IAutoMovieSkeletonPoseResolution.IReading,
  driver: IAutoMovieRigidTransform,
): IAutoMovieSecondaryChain.IPrepared {
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineRigidTransform.localPoint(driver, point);
  }
  const last: AutoMovieHumanoidBone = props.chain[props.chain.length - 1]!;
  const result:
    | IAutoMovieSecondaryChain.ISuccess
    | IAutoMovieSecondaryChain.IFailure =
    AutoMovieEngineMotionSecondary.prepare({
      root: local(frameOf(opening, props.chain[0]!).position),
      joints: props.chain.map(
        (
          _bone: AutoMovieHumanoidBone,
          i: number,
        ): IAutoMovieSecondaryChain.IJoint => ({
          tip: local(
            i + 1 < props.chain.length
              ? frameOf(opening, props.chain[i + 1]!).position
              : tipOf(context.body, opening, last),
          ),
          frequency: props.frequency,
          damping: props.damping,
          gravity: 0,
          radius: 0,
        }),
      ),
      anchor: (seconds: number): IAutoMovieTransform => {
        const at: IAutoMovieRigidTransform = frameOf(
          placed(context, seconds),
          props.driver,
        );
        return {
          translation: at.position,
          rotation: at.rotation,
          scale: { x: 1, y: 1, z: 1 },
        };
      },
      from: props.window.from,
      to: props.window.to,
      step: DRIVE,
    });
  if (result.success === false)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "chain",
      value: props.chain,
      reason: `the chain cannot follow: ${result.reason}`,
      fix: "name bones whose tips lie apart from their bases",
    });
  return result.value;
}

/*
 * The tip of a chain's last bone: its children's origins' centroid (the knuckles
 * of a hand), or for a leaf the point along its own long axis as far as its
 * offset from its parent.
 */
function tipOf(
  body: IAutoMovieMotionHumanBody,
  opening: IAutoMovieSkeletonPoseResolution.IReading,
  last: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  const children: readonly IAutoMovieBone[] = body.skeleton.bones.filter(
    (bone: IAutoMovieBone): boolean => bone.parent === last,
  );
  const end: IAutoMovieRigidTransform = frameOf(opening, last);
  return children.length === 0
    ? AutoMovieEngineRigidTransform.point(end, {
        x: 0,
        y: AutoMovieEngineVector3.length(
          body.skeleton.bones.find(
            (bone: IAutoMovieBone): boolean => bone.bone === last,
          )!.rest.translation,
        ),
        z: 0,
      })
    : AutoMovieEngineVector3.mean(
        children.map(
          (bone: IAutoMovieBone): IAutoMovieVector3 =>
            frameOf(opening, bone.bone).position,
        ),
      );
}

/*
 * The chain's joints that display its swing on the driver: each bone's world
 * rotation is its swing applied to its carried rest, read in its parent's frame
 * with its own rest undone.
 */
function swung(
  body: IAutoMovieMotionHumanBody,
  chain: readonly AutoMovieHumanoidBone[],
  rests: readonly IAutoMovieQuaternion[],
  driver: IAutoMovieQuaternion,
  pose: IAutoMovieSecondaryChain.IPose,
): IAutoMovieJointPose[] {
  const worlds: readonly IAutoMovieQuaternion[] = rests.map(
    (rest: IAutoMovieQuaternion, i: number): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.multiply(
        pose.segments[i]!.swing,
        AutoMovieEngineQuaternion.multiply(driver, rest),
      ),
  );
  return chain.map(
    (bone: AutoMovieHumanoidBone, i: number): IAutoMovieJointPose =>
      clampPreparedJoint(
        body,
        bone,
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(
              AutoMovieEngineQuaternion.multiply(
                worlds[i - 1] ?? driver,
                body.skeleton.bones.find(
                  (own: IAutoMovieBone): boolean => own.bone === bone,
                )!.rest.rotation,
              ),
            ),
            worlds[i]!,
          ),
        ),
      ),
  );
}

/*
 * The body beneath placed at a second.
 */
function placed(
  context: IAutoMovieMotionHumanActionContext,
  seconds: number,
): IAutoMovieSkeletonPoseResolution.IReading {
  return context.body.poseResolution.read(
    assembleHumanPosture(context.body, readHumanBeneath(context, seconds)).pose,
  );
}

/*
 * One bone's frame in a placed body.
 */
function frameOf(
  bones: IAutoMovieSkeletonPoseResolution.IReading,
  bone: AutoMovieHumanoidBone,
): IAutoMovieRigidTransform {
  const index: number = bones.index(bone);
  return {
    position: bones.position(index, { x: 0, y: 0, z: 0 }),
    rotation: bones.rotation(index, { x: 0, y: 0, z: 0, w: 1 }),
  };
}

/*
 * The driver's knot spacing, seconds. A body's own motion is band-limited well
 * under 10 Hz (gait kinematics are low-pass filtered at about 6 Hz, Winter,
 * Biomechanics and Motor Control of Human Movement, 4th ed., ch. 2), so knots
 * at 60 Hz sample the drive at over three times its Nyquist rate.
 */
const DRIVE: number = 1 / 60;

/*
 * The keys' spacing, seconds: twice the drive's, over the same band.
 */
const STEP: number = 1 / 30;
