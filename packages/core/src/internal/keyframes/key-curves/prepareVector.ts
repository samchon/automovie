import type { IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieCoreMotionKeyCurve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import type { IKernelRefusal } from "../../motion-validation/IKernelRefusal";
import { prepareMotionKeyClock } from "../prepareMotionKeyClock";
import { prepareMotionKeyVector } from "../prepareMotionKeySegments";
import { paths } from "./paths";
import { timePath } from "./timePath";

/** Prepare vector playback on one clock and certify Euclidean speed. */
export function prepareVector(
  keys: readonly AutoMovieCoreMotionKeyCurve.IVectorKey[],
  options?: AutoMovieCoreMotionKeyCurve.IPeakOptions,
):
  | IAutoMovieResult.ISuccess<AutoMovieCoreMotionKeyCurve.IPreparedVector, never>
  | IKernelRefusal<AutoMovieCoreMotionKeyCurve.RefusalKind> {
  const clock = prepareMotionKeyClock(
    keys.map((key: AutoMovieCoreMotionKeyCurve.IVectorKey): number => key.time),
    timePath,
    "keys.length",
    true,
  );
  if (!clock.success) return clock;
  const compiled = prepareMotionKeyVector(
    clock.value,
    {
      type: "vector",
      values: keys.map(
        (key: AutoMovieCoreMotionKeyCurve.IVectorKey): IAutoMovieVector3 => key.value,
      ),
      interpolation: keys,
    },
    paths,
    options?.peak ?? true,
  );
  return "success" in compiled
    ? compiled
    : { success: true, value: compiled.prepared };
}
