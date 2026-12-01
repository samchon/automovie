import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanChangeKey } from "./IHumanChangeKey";
import { prepareHumanJointChange } from "./prepareHumanJointChange";
import { prepareHumanLegChange } from "./prepareHumanLegChange";
import { prepareHumanRootChange } from "./prepareHumanRootChange";

/*
 * A posture changed over the one beneath it, as adding tracks: at each key the
 * difference of every joint and of the root from beneath to changed, so the
 * change rides whatever moves beneath it. A leg the change plants on a goal is
 * closed on that goal's ankle instead. A joint or a root that changes at no key
 * by more than the film's refinement has no track.
 *
 * Adding layers follow ozz-animation `744eb9d`,
 * `include/ozz/animation/offline/additive_animation_builder.h`: a track holds
 * its difference from a reference.
 */
export function prepareHumanChange(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IHumanChangeKey[],
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const bones: readonly AutoMovieHumanoidBone[] = keys.flatMap(
    (key: IHumanChangeKey): AutoMovieHumanoidBone[] =>
      Object.keys(key.changed.joints) as AutoMovieHumanoidBone[],
  );
  return [
    ...prepareHumanRootChange(keys, from, to),
    ...bones
      .filter(
        (bone: AutoMovieHumanoidBone, i: number): boolean =>
          bones.indexOf(bone) === i,
      )
      .flatMap(
        (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack[] =>
          prepareHumanJointChange(keys, bone, from, to),
      ),
    ...prepareHumanLegChange(context, keys, "left", from, to),
    ...prepareHumanLegChange(context, keys, "right", from, to),
  ];
}
