import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanChangeKey } from "./IHumanChangeKey";
import { prepareHumanJointChange } from "./prepareHumanJointChange";
import { prepareHumanLegChange } from "../../internal/action-preparation/prepareHumanLegChange";
import { prepareHumanRootChange } from "../../internal/action-preparation/prepareHumanRootChange";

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
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  return [
    ...prepareHumanRootChange(keys, start, end),
    // Each joint once, at the first key that changes it.
    ...keys.flatMap(
      (
        { changed }: IHumanChangeKey,
        k: number,
      ): IAutoMovieMotionHumanPreparedTrack[] =>
        (Object.keys(changed.joints) as AutoMovieHumanoidBone[]).flatMap(
          (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack[] =>
            keys
              .slice(0, k)
              .some(
                (before: IHumanChangeKey): boolean =>
                  bone in before.changed.joints,
              )
              ? []
              : prepareHumanJointChange(keys, bone, start, end),
        ),
    ),
    ...prepareHumanLegChange(context, keys, "left", start, end),
    ...prepareHumanLegChange(context, keys, "right", start, end),
  ];
}
