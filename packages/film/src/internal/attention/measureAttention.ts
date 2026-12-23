import type {
  IAutoMovieCompilerFilm, IAutoMovieCompilerFinding, IAutoMovieMotionInterval, IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import { refuse } from "../diagnostics/refuse";
import type { IAttentionStep } from "./IAttentionStep";
import type { IAttentionTrack } from "./IAttentionTrack";
import { measureStep } from "./measureStep";

/**
 * Find the spans in which a body stays still outside its declared holds.
 *
 * A body is still while the root mean square speed of all its joints stays
 * below a share of its own size per second. The measure asks neither for a
 * kind of body nor for a pose. Whether a still span looks wrong is left to
 * the reviewer of the picture.
 */
export function measureAttention(
  input: Omit<IAutoMovieCompilerFilm.IAttention, "performance"> & {
    readonly performance: Pick<IAutoMoviePerformanceReader, "interval" | "read">;
  },
): ReturnType<IAutoMovieCompilerFilm["attention"]> {
  const { performance, subjects, interval, holds } = input;
  const { start, end } = interval;
  // @todo `IAttention` has no field for these three inputs. When it carries
  // the output frame period, the shortest span in seconds and the relative
  // speed in 1/s, the declared values replace them. Until then a motion that
  // repeats exactly at the sample period reads as still. The relative speed
  // moves a body that fills a picture of 1080 lines by one line per frame at
  // 24 frames per second.
  const step: number = 0.25;
  const limit: number = 1.5;
  const relativeSpeed: number = 24 / 1080;
  if (start > end || start < performance.interval.start || end > performance.interval.end ||
    !Number.isSafeInteger(Math.ceil((end - start) / step)))
    return refuse("film.attention", "clock", ["interval"], { start, end }, "An addressable performance interval",
      "The requested sampling window is invalid.", "Select ordered film seconds within the retained performance.");

  const tracks: Map<string, IAttentionTrack> = new Map();
  for (const [index, subject] of subjects.entries())
    if (!tracks.has(subject)) tracks.set(subject, { index, subject, holds: [], steps: [], previous: null, size: 0 });
  if (!tracks.size) return { success: true, value: [] };
  for (const [i, hold] of (holds ?? []).entries()) {
    const track: IAttentionTrack | undefined = tracks.get(hold.subject);
    if (!track) continue;
    if (hold.start >= hold.end)
      return refuse("film.attention", "clock", ["holds", i], { ...hold }, "A finite intentional hold",
        "This hold has no positive duration.", "Supply increasing film seconds for the hold.");
    if (hold.end > start && hold.start < end) track.holds.push(hold);
  }

  function fault(track: IAttentionTrack, filmTime: number, expected: string, reason: string, fix: string): IAutoMovieCompilerFinding {
    return { ...filmFinding("film.attention", "service", ["subjects", track.index], track.subject, expected, reason, fix),
      location: { subject: track.subject, filmTime } };
  }

  function still(track: IAttentionTrack, current: IAttentionStep): boolean {
    const middle: number = current.start + (current.end - current.start) / 2;
    return current.speed <= relativeSpeed * track.size &&
      !track.holds.some((hold: IAutoMovieMotionInterval): boolean => hold.start <= middle && middle <= hold.end);
  }

  // One world observation serves every requested subject at this instant.
  // An integer ordinal avoids drifting across the closing performance pose.
  let prior: number = start;
  for (let i: number = 0; ; ++i) {
    const filmSecond: number = start + i * step;
    if (filmSecond > end) break;
    if (i > 0 && filmSecond <= prior)
      return refuse("film.attention", "clock", ["interval"], { start, end }, "Distinct sample times",
        "The clock cannot distinguish adjacent observations.", "Choose a nearer time origin.");
    const sample: ReturnType<typeof performance.read> = performance.read({ filmSecond });
    if (!sample.success) return sample;
    const bodies: Map<string, readonly IAutoMoviePerformanceReader.IFrame[]> = new Map();
    for (const body of sample.value.performers)
      if (tracks.has(body.id)) bodies.set(body.id, body.frames.filter((frame): boolean => frame.type === "joint"));
    const errors: IAutoMovieCompilerFinding[] = [];
    for (const track of tracks.values()) {
      const frames: readonly IAutoMoviePerformanceReader.IFrame[] = bodies.get(track.subject) ?? [];
      if (!frames.length) {
        errors.push(fault(track, filmSecond, "Joint frames of the subject",
          bodies.has(track.subject) ? "The performance was prepared without the joints of this subject." :
            "The performance has no such subject at this time.",
          "Prepare the performance with the keypoints or joint frames of the subject."));
        continue;
      }
      const moved: ReturnType<typeof measureStep> = measureStep(track.previous, frames, filmSecond - prior);
      if (!moved) {
        errors.push(fault(track, filmSecond, "The same joints at every sample",
          "The joints of this subject changed between two samples.", "Select an interval with one set of joints."));
        continue;
      }
      if (track.previous) track.steps.push({ start: prior, end: filmSecond, speed: moved.speed, point: moved.point });
      track.size = Math.max(track.size, moved.size);
      track.previous = frames;
    }
    if (errors.length) return { success: false, value: null, errors };
    prior = filmSecond;
    if (filmSecond === end || end - start < limit) break;
  }

  const errors: IAutoMovieCompilerFinding[] = [];
  const spans: IAutoMovieCompilerFilm.IAttentionSpan[] = [];
  for (const track of tracks.values()) {
    if (track.steps.length && !track.size) {
      errors.push(fault(track, start, "A body with an extent", "All joints of this subject lie in one point, so it has no size.",
        "Request at least two separate joints of the subject."));
      continue;
    }
    let first: IAttentionStep | null = null;
    for (const [i, current] of track.steps.entries()) {
      if (!still(track, current)) {
        first = null;
        continue;
      }
      first ??= current;
      const next: IAttentionStep | undefined = track.steps[i + 1];
      const duration: number = current.end - first.start;
      if (duration < limit || (next && still(track, next))) continue;
      spans.push({ subject: track.subject, start: first.start, end: current.end, duration, limit, point: current.point });
    }
  }
  return errors.length ? { success: false, value: null, errors } : { success: true, value: spans };
}
