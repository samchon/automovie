import type {
  IAutoMovieCompilerFilm, IAutoMovieCompilerFinding, IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader, IAutoMovieVector3,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import { refuse } from "../diagnostics/refuse";
import type { IAttentionPose } from "./IAttentionPose";
import type { IAttentionTrack } from "./IAttentionTrack";
import { attentionPosture } from "./attentionPosture";

export function measureAttention(
  input: Omit<IAutoMovieCompilerFilm.IAttention, "performance"> & {
    readonly performance: Pick<IAutoMoviePerformanceReader, "interval" | "read">;
  },
): ReturnType<IAutoMovieCompilerFilm["attention"]> {
  const { performance, subjects, interval, holds } = input;
  const { start, end } = interval;
  const step: number = 0.25;
  const limit: number = 1.5;
  const speed: number = 0.03;
  if (!(Number.isFinite(start) && Number.isFinite(end) && start <= end &&
    start >= performance.interval.start && end <= performance.interval.end &&
    Number.isSafeInteger(Math.ceil((end - start) / step))))
    return refuse("film.attention", "clock", ["interval"], { start, end }, "An addressable performance interval",
      "The requested sampling window is invalid.", "Select ordered film seconds within the retained performance.");

  const tracks: Map<string, IAttentionTrack> = new Map();
  for (const [index, subject] of subjects.entries())
    if (!tracks.has(subject))
      tracks.set(subject, { index, subject, holds: [], spans: [], hold: 0, previous: null, start: null });
  if (!tracks.size) return { success: true, value: [] };
  for (const [i, hold] of (holds ?? []).entries()) {
    const track: IAttentionTrack | undefined = tracks.get(hold.subject);
    if (!track) continue;
    if (!(Number.isFinite(hold.start) && Number.isFinite(hold.end) && hold.start < hold.end))
      return refuse("film.attention", "clock", ["holds", i], { ...hold }, "A finite intentional hold",
        "This hold has no positive duration.", "Supply increasing film seconds for the hold.");
    if (hold.end > start && hold.start < end) track.holds.push(hold);
  }
  for (const track of tracks.values()) track.holds.sort((a, b): number => a.start - b.start);

  function close(track: IAttentionTrack, until: number): void {
    if (track.start === null) return;
    const duration: number = until - track.start;
    if (duration >= limit) track.spans.push({
      subject: track.subject, start: track.start, end: until, duration, limit, point: { ...track.previous!.point },
    });
    track.start = null;
  }

  function steady(a: IAttentionPose, b: IAttentionPose, distance: number): boolean {
    for (const joint of ["chest", "leftHand", "rightHand"] as const) {
      const p: IAutoMovieVector3 = a[joint];
      const q: IAutoMovieVector3 = b[joint];
      if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) > distance) return false;
    }
    return true;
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
    const poses: Map<string, IAttentionPose | null> = new Map();
    for (const person of sample.value.performers) {
      if (!tracks.has(person.id)) continue;
      const pose: IAttentionPose | null | undefined = attentionPosture(person);
      if (pose !== undefined) poses.set(person.id, pose);
    }
    const errors: IAutoMovieCompilerFinding[] = [];
    const middle: number = prior + (filmSecond - prior) / 2;
    for (const track of tracks.values()) {
      const current: IAttentionPose | null | undefined = poses.get(track.subject);
      if (current === undefined) {
        errors.push({ ...filmFinding("film.attention", "service", ["subjects", track.index], track.subject,
          "Observed trunk, arm and leg joints", "This performer lacks world keypoints for the posture check.",
          "Prepare the retained performance with the performer's keypoints."), location: { subject: track.subject, filmTime: filmSecond } });
        continue;
      }
      while (track.hold < track.holds.length && track.holds[track.hold]!.end < middle) ++track.hold;
      const hold: IAutoMovieMotionInterval | undefined = track.holds[track.hold];
      if (track.previous && current && (!hold || hold.start > middle) &&
        steady(track.previous, current, (filmSecond - prior) * speed)) track.start ??= prior;
      else close(track, prior);
      track.previous = current;
    }
    if (errors.length) return { success: false, value: null, errors };
    prior = filmSecond;
    if (filmSecond === end || end - start < limit) break;
  }
  const spans: IAutoMovieCompilerFilm.IAttentionSpan[] = [];
  for (const track of tracks.values()) {
    close(track, prior);
    for (const span of track.spans) spans.push(span);
  }
  return { success: true, value: spans };
}
