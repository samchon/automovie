import type {
  IAutoMovieFormationMotion,
  IAutoMovieFormationMotionSegment,
} from "@automovie/interface";

import type { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { hypotBinary64 } from "../binary64/binary64Operations";
import type { IFormationCadenceCue } from "./IFormationCadenceCue";
import { prepareFormationCueRatio } from "./prepareFormationCueRatio";

/** Prepare completed intervals in stable start order, including nested cues. */
export function prepareFormationMotionSegments(
  motions: readonly IAutoMovieFormationMotion[],
  formation: string,
): AutoMovieGeometryPopulationFormation.IFormationCadenceReader {
  const prefix: IAutoMovieFormationMotionSegment[] = [];
  let cursor: number = 0;
  let held: string | null = null;
  function hold(
    motion: string | null,
    seconds: number,
  ): IAutoMovieFormationMotionSegment {
    return { motion, seconds, distance: 0, turn: 0 };
  }
  const cues: IFormationCadenceCue[] = motions
    .filter((cue): boolean => cue.formation === formation)
    .sort((left, right): number => left.start - right.start)
    .map((cue): IFormationCadenceCue => {
      const { start, end, motion = null } = cue;
      if (start > cursor) prefix.push(hold(held, start - cursor));
      const throughGap: number = prefix.length;
      const begin: number = Math.max(cursor, start);
      const closed: number = Math.max(begin, end);
      cursor = closed;
      held = motion;
      if (closed === begin) {
        const empty: IAutoMovieFormationMotionSegment = hold(motion, 0);
        prefix.push(empty);
        return { start, closed, throughGap, motion, sample: () => empty };
      }
      const ratio = prepareFormationCueRatio(cue);
      const initial: number = begin === start ? 0 : ratio(begin);
      const distance: number = hypotBinary64(
        cue.to.translation.x - cue.from.translation.x,
        cue.to.translation.z - cue.from.translation.z,
      );
      const turn: number =
        Math.abs(cue.to.facingOffsetDeg - cue.from.facingOffsetDeg) * Math.PI;
      function sample(t: number): IAutoMovieFormationMotionSegment {
        const covered: number = (t >= end ? 1 : ratio(t)) - initial;
        if (covered === 0) return hold(motion, t - begin);
        return {
          motion,
          seconds: t - begin,
          distance: distance * covered,
          turn: (turn * covered) / 180,
        };
      }
      prefix.push(sample(closed));
      return { start, closed, throughGap, motion, sample };
    });

  function read<Value>(
    time: number,
    completed: (length: number) => Value,
    add: (value: Value, segment: IAutoMovieFormationMotionSegment) => Value,
  ): Value {
    const t: number = Math.max(0, time);
    // Both keys are monotone. A zero-length cue enters only after its start.
    let low: number = 0;
    let high: number = cues.length;
    while (low < high) {
      const mid: number = low + Math.floor((high - low) / 2);
      const cue: IFormationCadenceCue = cues[mid]!;
      if (cue.start < t && cue.closed <= t) low = mid + 1;
      else high = mid;
    }
    const next: IFormationCadenceCue | undefined = cues[low];
    if (next !== undefined && next.start < t) {
      let value: Value = add(completed(next.throughGap), next.sample(t));
      // Earlier travel covers all remaining started cues up to this instant.
      // Each still changes the motion observed by an arbitrary fold.
      for (let i: number = low + 1; i < cues.length && cues[i]!.start < t; ++i)
        value = add(value, hold(cues[i]!.motion, 0));
      return value;
    }
    const prior: IFormationCadenceCue | undefined = cues[low - 1];
    const value: Value = completed(prior === undefined ? 0 : prior.throughGap + 1);
    const gap: number = t - (prior?.closed ?? 0);
    return gap > 0 ? add(value, hold(prior?.motion ?? null, gap)) : value;
  }
  function segments(t: number): IAutoMovieFormationMotionSegment[] {
    // Segments are mutable output records. A consumer editing an earlier
    // result must not change the prefix used by a later seek or fold.
    return read<IAutoMovieFormationMotionSegment[]>(
      t,
      (length) => Array.from({ length }, (_, i) => ({ ...prefix[i]! })),
      (list, segment) => {
        list.push(segment);
        return list;
      },
    );
  }
  function prepareFold<Value>(
    start: Value,
    add: (value: Value, segment: IAutoMovieFormationMotionSegment) => Value,
  ): (t: number) => Value {
    const folded: Value[] = [start];
    for (const segment of prefix)
      folded.push(add(folded[folded.length - 1]!, segment));
    const completed = (length: number): Value => folded[length]!;
    return (t): Value => read(t, completed, add);
  }
  return Object.assign(segments, { prepareFold });
}
