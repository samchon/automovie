import type {
  IAutoMovieClip,
  IAutoMovieSampledChannel,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import { AutoMovieKinematicsSequence } from "../../resolve/AutoMovieKinematicsSequence";
import { motionFailure } from "../motion/motionFailure";

export function prepareClip(
  clip: IAutoMovieClip,
): ReturnType<Motion["query"]["prepareClip"]> {
  let prepared: AutoMovieKinematicsSequence.ISampleClip;
  try {
    prepared =
      AutoMovieKinematicsSequence.prepareSampleClip(structuredClone(clip));
  } catch (cause) {
    const path = cause instanceof Error && "path" in cause && typeof cause.path === "string"
      ? cause.path
      : "";
    const track = /^\$clip\.tracks\[(\d+)\]/.exec(path);
    return motionFailure(
      "motion.prepareClip",
      "parameter",
      clip.id,
      "a clip with valid, unique channels",
      cause instanceof Error
        ? cause.message
        : "The supplied clip could not be retained.",
      track ? ["tracks", Number(track[1])] : ["duration"],
    );
  }
  function read(second: number): ReturnType<Motion.IClipReader["read"]> {
    return {
      success: true,
      value: cloneSampledChannels(prepared.sample(second)),
    };
  }
  return {
    success: true,
    value: {
      keys: Object.freeze([...prepared.keys]),
      read,
      batch: (times) => times.map(read),
    },
  };
}

function cloneSampledChannels(
  channels: readonly IAutoMovieSampledChannel[],
): IAutoMovieSampledChannel[] {
  const out: IAutoMovieSampledChannel[] = new Array(channels.length);
  for (let i = 0; i < channels.length; ++i) {
    const item = channels[i]!;
    out[i] = { channel: { ...item.channel }, value: item.value.slice() };
  }
  return out;
}
