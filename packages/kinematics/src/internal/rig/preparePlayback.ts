import {
  AutoMovieGeometryKeyframesOperations as Keys,
  AutoMovieGeometryKeyframeSearch as Search,
} from "@automovie/geometry";
import type {
  IAutoMovieMotion,
  IAutoMovieMotionSample,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import { prepareEasedSegment } from "../keyframes/motion-sampling/prepareEasedSegment";
import { prepareInterpolateKeys } from "../keyframes/motion-sampling/prepareInterpolateKeys";
import { prepareMotionSample } from "../keyframes/motion-sampling/prepareMotionSample";
import { constraintResult } from "./constraintResult";

export function preparePlayback(
  source: IAutoMovieMotion,
): ReturnType<Motion["query"]["preparePlayback"]> {
  return constraintResult("$input", () => {
    const motion = structuredClone(source);
    const keys = motion.keyframes;
    if (!keys.length) throw new RangeError("A motion needs at least one key.");
    const local = Keys.prepareNativePlaybackTime(motion);
    const at = prepareMotionSample(motion);
    const between = prepareInterpolateKeys(motion);
    const segments: ((second: number) => IAutoMovieMotionSample)[] = [];
    for (const [i, key] of keys.entries()) {
      if (!Number.isFinite(key.time) || (i && keys[i - 1]!.time >= key.time))
        throw new RangeError("Motion keys must be finite and strictly increasing.");
      if (i) {
        const before = keys[i - 1]!;
        segments.push(prepareEasedSegment(before, key, between(before, key, i - 1)));
      }
    }
    const first = keys[0]!;
    const last = keys[keys.length - 1]!;
    const locate = keys.length < 2 ? null : Search.prepareSegment(keys.length, (
      i,
    ) => keys[i]!.time, "next");
    let hint = 0;
    function read(second: number) {
      return constraintResult("$input.seconds", () => {
        if (!Number.isFinite(second))
          throw new RangeError("Expected a finite playback time.");
        const time = local(second);
        if (!locate || time <= first.time) return structuredClone(at(first));
        if (time >= last.time) return structuredClone(at(last));
        hint = locate(time, hint);
        const key = keys[hint]!;
        return structuredClone(key.time === time ? at(key) : segments[hint]!(time));
      });
    }
    return { read, batch: (times: readonly number[]) => times.map(read) };
  });
}
