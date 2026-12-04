import {
  AutoMovieEngineQuaternion,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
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
import type { IHumanFollowKey } from "../prepared-tracks/IHumanFollowKey";
import { prepareFrameHumanBone } from "./prepareFrameHumanBone";
import { prepareHumanFollowChain } from "./prepareHumanFollowChain";
import { prepareHumanJointTrack } from "../../compose/prepared/prepareHumanJointTrack";
import { preparePlaceHumanBeneath } from "./preparePlaceHumanBeneath";
import { prepareSwingHumanChain } from "./prepareSwingHumanChain";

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
  const { start, end }: IHumanFollow["window"] = props.window;
  const place: (t: number) => IAutoMovieSkeletonPoseResolution.IReading =
    preparePlaceHumanBeneath(context);
  const frame: (
    bones: IAutoMovieSkeletonPoseResolution.IReading,
  ) => IAutoMovieRigidTransform = prepareFrameHumanBone(
    context.body,
    props.driver,
  );
  const opening: IAutoMovieSkeletonPoseResolution.IReading = place(start);
  const opened: IAutoMovieRigidTransform = frame(opening);
  function driver(t: number): IAutoMovieRigidTransform {
    return t === start ? opened : frame(place(t));
  }
  const carried: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    opened.rotation,
  );
  const links: readonly IAutoMovieRigidTransform[] = props.chain.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieRigidTransform =>
      prepareFrameHumanBone(context.body, bone)(opening),
  );
  const rests: readonly IAutoMovieQuaternion[] = links.map(
    (link: IAutoMovieRigidTransform): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.multiply(carried, link.rotation),
  );
  const chain: IAutoMovieSecondaryChain.IPrepared = prepareHumanFollowChain(
    context.body,
    props,
    driver,
    opening,
    opened,
    links,
  );
  const swing: (
    driver: IAutoMovieQuaternion,
    pose: IAutoMovieSecondaryChain.IPose,
  ) => IAutoMovieJointPose[] = prepareSwingHumanChain(
    context.body,
    props.chain,
    rests,
  );
  const span: number = end - start;
  const count: number = Math.max(1, Math.ceil(span / (2 * HUMAN_KEY_FINEST)));
  const keys: readonly IHumanFollowKey[] = Array.from(
    { length: count + 1 },
    (_unused: unknown, i: number): IHumanFollowKey => {
      const time: number = start + (span * i) / count;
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
