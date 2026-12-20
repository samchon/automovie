import type { IAutoMovieClip, IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { AutoMovieKinematicsSequence } from "../../resolve/AutoMovieKinematicsSequence";
import { motionFailure } from "../motion/motionFailure";

export function prepareClip(clip: IAutoMovieClip): ReturnType<Motion["prepareClip"]> {
  let prepared: AutoMovieKinematicsSequence.ISampleClip;
  try {
    prepared = AutoMovieKinematicsSequence.prepareSampleClip(structuredClone(clip));
  } catch (cause) {
    const path = cause instanceof Error && "path" in cause && typeof cause.path === "string" ? cause.path : "";
    const track = /^\$clip\.tracks\[(\d+)\]/.exec(path);
    return motionFailure("motion.prepareClip", "parameter", clip.id, "a clip with valid, unique channels",
      cause instanceof Error ? cause.message : "The supplied clip could not be retained.",
      track ? ["tracks", Number(track[1])] : ["duration"]);
  }
  function read(second: number): ReturnType<Motion.IClipReader["read"]> {
    if (!Number.isFinite(second)) return motionFailure("motion.prepareClip", "range", null,
      "a finite clip time", "A nonfinite time cannot be sampled.", ["second"]);
    return { success: true, value: structuredClone(prepared.sample(second)) };
  }
  return { success: true, value: { keys: Object.freeze([...prepared.keys]), read, batch: (times) => times.map(read) } };
}
