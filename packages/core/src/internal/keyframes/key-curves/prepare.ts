import type { IAutoMovieResult } from "@automovie/interface";

import type {
  AutoMovieCoreMotionKeyCurve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import type { IKernelRefusal } from "../../motion-validation/IKernelRefusal";
import { prepareMotionKeyClock } from "../prepareMotionKeyClock";
import { prepareMotionKeyScalar } from "../prepareMotionKeySegments";
import { paths } from "./paths";
import { timePath } from "./timePath";

/** Prepare scalar playback, tangent admission and closed-segment proofs. */
export function prepare(
  keys: readonly AutoMovieCoreMotionKeyCurve.IKey[],
  options?: AutoMovieCoreMotionKeyCurve.IOptions,
):
  | IAutoMovieResult.ISuccess<AutoMovieCoreMotionKeyCurve.IPrepared, never>
  | IKernelRefusal<AutoMovieCoreMotionKeyCurve.RefusalKind> {
  const clock = prepareMotionKeyClock(
    keys.map((key: AutoMovieCoreMotionKeyCurve.IKey): number => key.time),
    timePath,
    "keys.length",
    true,
  );
  if (!clock.success) return clock;
  const compiled = prepareMotionKeyScalar(
    clock.value,
    {
      type: "scalar",
      values: keys.map(
        (key: AutoMovieCoreMotionKeyCurve.IKey): number => key.value,
      ),
      interpolation: keys,
      ...(options?.angle === undefined ? {} : { angle: options.angle }),
    },
    paths,
    options?.peak ?? true,
  );
  return "success" in compiled
    ? compiled
    : { success: true, value: compiled.prepared };
}
