import type {
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  AutoMovieCoreMotionKeyCurve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import type { IKernelRefusal } from "../../motion-validation/IKernelRefusal";
import { prepareMotionKeyRotation } from "../key-segments/prepareMotionKeyRotation";
import { prepareMotionKeyClock } from "../prepareMotionKeyClock";
import { paths } from "./paths";
import { timePath } from "./timePath";

/**
 * Prepare the signed stop arcs and the spherical cubic at pass segments.
 *
 * Pass segments with four identical signed controls are stationary.
 * A certified two-key pass exposes its rate, peak and speed bound.
 * Other moving pass segments expose value only. A stop segment keeps
 * its zero one-sided endpoint rate when its interior rate is out of range.
 */
export function prepareRotation(
  keys: readonly AutoMovieCoreMotionKeyCurve.IRotationKey[],
):
  | IAutoMovieResult.ISuccess<AutoMovieCoreMotionKeyCurve.IPreparedRotation, never>
  | IKernelRefusal<"times" | "domain"> {
  const clock = prepareMotionKeyClock(
    keys.map(
      (key: AutoMovieCoreMotionKeyCurve.IRotationKey): number => key.time,
    ),
    timePath,
    "keys.length",
    true,
  );
  if (!clock.success) return clock;
  const compiled = prepareMotionKeyRotation(
    clock.value,
    {
      type: "rotation",
      values: keys.map(
        (key: AutoMovieCoreMotionKeyCurve.IRotationKey): IAutoMovieQuaternion => key.value,
      ),
      interpolation: keys,
    },
    paths,
  );
  return "success" in compiled
    ? compiled
    : { success: true, value: compiled.prepared };
}
