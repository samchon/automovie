import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieQuaternion,
  IAutoMovieSecondaryChain,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { HUMAN_KEY_FINEST } from "./HUMAN_KEY_FINEST";
import type { IHumanFollow } from "./IHumanFollow";
import type { IHumanFollowKey } from "./IHumanFollowKey";
import { frameHumanBone } from "./frameHumanBone";
import { placeHumanBeneath } from "./placeHumanBeneath";
import { prepareHumanFollowChain } from "./prepareHumanFollowChain";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { swingHumanChain } from "./swingHumanChain";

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
  const { from, to }: IHumanFollow["window"] = props.window;
  const opening: IAutoMovieSkeletonPoseResolution.IReading = placeHumanBeneath(
    context,
    from,
  );
  const carried: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frameHumanBone(opening, props.driver).rotation,
  );
  const rests: readonly IAutoMovieQuaternion[] = props.chain.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.multiply(
        carried,
        frameHumanBone(opening, bone).rotation,
      ),
  );
  const chain: IAutoMovieSecondaryChain.IPrepared = prepareHumanFollowChain(
    context,
    props,
    opening,
  );
  const count: number = Math.max(
    1,
    Math.ceil((to - from) / (2 * HUMAN_KEY_FINEST)),
  );
  const keys: readonly IHumanFollowKey[] = Array.from(
    { length: count + 1 },
    (_unused: unknown, i: number): IHumanFollowKey => {
      const time: number = from + ((to - from) * i) / count;
      return {
        time,
        joints: swingHumanChain(
          context.body,
          props.chain,
          rests,
          frameHumanBone(placeHumanBeneath(context, time), props.driver)
            .rotation,
          chain.sample(time),
        ),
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
          (key: IHumanFollowKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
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
