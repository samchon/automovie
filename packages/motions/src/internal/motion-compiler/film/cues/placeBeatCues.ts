import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieResult,
  IAutoMovieMotionError,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Place beats and bar beginnings at the authored tempo, count and meter. Beat
 * `i` falls at `start + 60 i / bpm`, and a bar's downbeat is listed before its
 * beat.
 */
export function placeBeatCues(
  beats: IAutoMovieMotionHumanCue.IBeats,
): IAutoMovieResult<IAutoMovieScheduleCue[], IAutoMovieMotionError, null> {
  const { bpm, count }: IAutoMovieMotionHumanCue.IBeats = beats;
  const start: number = beats.start ?? 0;
  const meter: number = beats.meter ?? 4;
  for (const [axis, value, unit] of [
    ["bpm", bpm, "beats per minute"],
    ["count", count, "beats"],
    ["meter", meter, "beats per bar"],
  ] as const) {
    const admitted: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange(axis, value, {
        kind: "range", minimum: 0, maximum: null, unit, open: "minimum",
      });
    if (!admitted.success) return admitted;
  }
  if (!Number.isFinite(start))
    return refuseHumanMotion({
      kind: "parameter", axis: "start", value: start,
      reason: "the first beat has no film second",
      fix: "give a finite film second",
    });
  // An endless count also lands here.
  if (!(count + Math.ceil(count / meter) <= 2 ** 32 - 1))
    return refuseHumanMotion({
      kind: "parameter", axis: "count", value: count,
      reason: "the beat track holds more cues than an array can",
      fix: "reduce the beat count or split the track",
    });
  const track: IAutoMovieScheduleCue[] = [];
  for (let i: number = 0; i < count; ++i) {
    const time: number = start + (i * 60) / bpm;
    if (i % meter === 0) track.push({ name: "downbeat", time });
    track.push({ name: "beat", time });
  }
  return { success: true, value: track };
}
