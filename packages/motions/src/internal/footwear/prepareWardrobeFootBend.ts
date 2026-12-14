import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWardrobeFootBendKey } from "./prepare-wardrobe-foot-bend/IWardrobeFootBendKey";

/** Read guidance from the laid elbow keys while the trajectory fits each pose. */
export function prepareWardrobeFootBend(
  keys: readonly IWardrobeFootBendKey[],
  transport: IAutoMovieVector3,
): (time: number) => IAutoMovieVector3 {
  const first: number = keys[0]!.time;
  const last: number = keys[keys.length - 1]!.time;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const after = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    keys.length,
    (index) => keys[index]!.time,
  );
  const intervals = keys.slice(1).map((key, index) => {
    const from: IWardrobeFootBendKey = keys[index]!;
    const lerp = AutoMovieCoreVector3.prepareLerp(from.bend, key.bend);
    const rate: number = 1 / (key.time - from.time);
    return (time: number): IAutoMovieVector3 =>
      lerp(share((time - from.time) * rate));
  });
  return (time): IAutoMovieVector3 => {
    if (time < first || last < time) return { ...transport };
    const before: number = after(time) - 1;
    const key: IWardrobeFootBendKey = keys[before]!;
    return time === key.time ? { ...key.bend } : intervals[before]!(time);
  };
}
