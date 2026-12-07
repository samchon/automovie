import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalImpulseEvent,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";

/**
 * Index the rounded clocks once for playback whose receipts have settled.
 * Live simulation reads its mutable receipt arrays for each interval.
 */
export function prepareCompletedPhysicalPlaybackBreaks(
  contacts: readonly IAutoMovieContactReceipt[],
  impulses: readonly IAutoMoviePhysicalImpulseEvent[],
  rate: number,
): (body: string, bone: string) => (step: number) => boolean {
  const struck = new Map<string, Set<number>>();
  for (const impulse of impulses) {
    let steps = struck.get(impulse.body);
    if (steps === undefined) struck.set(impulse.body, steps = new Set());
    steps.add(Math.round(impulse.time * rate));
  }
  const touched = new Map<
    string,
    Map<string, AutoMovieEngineKeyframeSearch.IInterval[]>
  >();
  for (const receipt of contacts) {
    const interval: AutoMovieEngineKeyframeSearch.IInterval = {
      start: Math.round(receipt.start * rate) - 1,
      end: Math.round(receipt.end * rate),
    };
    for (const { body, bone } of [receipt.a, receipt.b]) {
      let bones = touched.get(body);
      if (bones === undefined) touched.set(body, bones = new Map());
      let intervals = bones.get(bone);
      if (intervals === undefined) bones.set(bone, intervals = []);
      intervals.push(interval);
    }
  }
  return (body, bone) => {
    const steps = struck.get(body);
    const intervals = touched.get(body)?.get(bone);
    if (intervals === undefined) return (step) => steps?.has(step) === true;

    // Only membership matters. Overlapping episodes share one interval.
    intervals.sort((a, b): number => a.start - b.start);
    const merged: { start: number; end: number }[] = [];
    for (const interval of intervals) {
      const last = merged.at(-1);
      if (last !== undefined && interval.start <= last.end)
        last.end = Math.max(last.end, interval.end);
      else merged.push({ ...interval });
    }
    const touch = AutoMovieEngineKeyframeSearch.prepareFirstContaining(
      merged,
    );
    return (step) => steps?.has(step) === true || touch(step) !== undefined;
  };
}
