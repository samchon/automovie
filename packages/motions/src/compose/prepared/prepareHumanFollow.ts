import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSecondaryChain,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { HUMAN_KEY_FINEST } from "./HUMAN_KEY_FINEST";
import type { IHumanFollow } from "./IHumanFollow";
import type { IHumanFollowKey } from "./IHumanFollowKey";
import { prepareFrameHumanBone } from "./frameHumanBone";
import { preparePlaceHumanBeneath } from "./placeHumanBeneath";
import { prepareHumanFollowChain } from "./prepareHumanFollowChain";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { prepareSwingHumanChain } from "./swingHumanChain";

/*
 * A chain of the body following its driver bone with damped motion, as joint
 * tracks (`AutoMovieMotionHumanSecondary.follow`).
 *
 * The chain's shape on its driver as the window opens is its rest: the root of
 * the first bone and the tip of every bone in the driver's frame. The engine's
 * secondary chain (`AutoMovieEngineMotionSecondary`) answers each tip as an
 * exact damped oscillator about that carriage, driven by the driver's motion
 * beneath. The response is keyed at every second knot of its drive, over which
 * a body's band-limited motion stays resolved.
 */
export function prepareHumanFollow(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanFollow,
): IAutoMovieMotionHumanPreparedTrack[] {
  const { from: start, to: end }: IHumanFollow["window"] = props.window;
  const place: (t: number) => IAutoMovieSkeletonPoseResolution.IReading =
    preparePlaceHumanBeneath(context);
  const frame: (
    bones: IAutoMovieSkeletonPoseResolution.IReading,
  ) => IAutoMovieRigidTransform = prepareFrameHumanBone(
    context.body,
    props.driver,
  );
  function driver(t: number): IAutoMovieRigidTransform {
    return frame(place(t));
  }
  const opening: IAutoMovieSkeletonPoseResolution.IReading = place(start);
  const opened: IAutoMovieRigidTransform = frame(opening);
  const carried: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    opened.rotation,
  );
  const rests: readonly IAutoMovieQuaternion[] = props.chain.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.multiply(
        carried,
        prepareFrameHumanBone(context.body, bone)(opening).rotation,
      ),
  );
  const chain: IAutoMovieSecondaryChain.IPrepared = prepareHumanFollowChain(
    context.body,
    props,
    driver,
    opening,
    opened,
  );
  const swing: (
    driver: IAutoMovieQuaternion,
    pose: IAutoMovieSecondaryChain.IPose,
  ) => IAutoMovieJointPose[] = prepareSwingHumanChain(
    context.body,
    props.chain,
    rests,
  );
  const count: number = Math.max(
    1,
    Math.ceil((end - start) / (2 * HUMAN_KEY_FINEST)),
  );
  const keys: readonly IHumanFollowKey[] = Array.from(
    { length: count + 1 },
    (_unused: unknown, i: number): IHumanFollowKey => {
      const time: number = start + ((end - start) * i) / count;
      return {
        time,
        joints: swing(driver(time).rotation, chain.sample(time)),
      };
    },
  );
  return props.chain.map(
    (
      bone: AutoMovieHumanoidBone,
      b: number,
    ): IAutoMovieMotionHumanPreparedTrack =>
      prepareHumanJointTrack({
        ...props.window,
        bone,
        blend: "replace",
        angles: keys.map(
          ({
            time,
            joints,
          }: IHumanFollowKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const joint: IAutoMovieJointPose = joints[b]!;
            return {
              type: "pass",
              time,
              value: {
                x: joint.flexion ?? 0,
                y: joint.abduction ?? 0,
                z: joint.twist ?? 0,
              },
            };
          },
        ),
      }),
  );
}
