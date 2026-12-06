import type {
  IAutoMovieFormationCadenceSegment,
  IAutoMovieFormationMotion,
} from "@automovie/interface";

import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import type { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";
import type { IFormationCadenceCue } from "./IFormationCadenceCue";
import { prepareFormationCueRatio } from "./prepareFormationCueRatio";

export function prepareFormationCadenceSegments(
  motions: readonly IAutoMovieFormationMotion[],
  formation: string,
): AutoMovieEnginePopulationFormation.IFormationCadenceReader {
  const cues: IFormationCadenceCue[] = motions
    .filter(
      (cue: IAutoMovieFormationMotion): boolean => cue.formation === formation,
    )
    .sort(
      (
        left: IAutoMovieFormationMotion,
        right: IAutoMovieFormationMotion,
      ): number => left.start - right.start,
    )
    .map((cue: IAutoMovieFormationMotion): IFormationCadenceCue => {
      const ratio = prepareFormationCueRatio(cue);
      return {
        start: cue.start,
        end: cue.end,
        gait: cue.gait ?? cue.action,
        distance: Math.hypot(
          cue.to.translation.x - cue.from.translation.x,
          cue.to.translation.z - cue.from.translation.z,
        ),
        turn: Math.abs(cue.to.facingOffsetDeg - cue.from.facingOffsetDeg) * Math.PI,
        ratio: (t: number): number => t >= cue.end ? 1 : ratio(t),
      };
    });
  function traverse(t: number): IAutoMovieFormationCadenceSegment[] {
    const end: number = Math.max(0, t);
    const segments: IAutoMovieFormationCadenceSegment[] = [];
    let cursor: number = 0;
    let gait: string | null = null;
    function hold(end: number): void {
      if (end <= cursor) return;
      segments.push({ gait, seconds: end - cursor, distance: 0, turn: 0 });
      cursor = end;
    }
    for (const cue of cues) {
      if (cue.start >= end) break;
      hold(cue.start);
      const closed: number = Math.min(cue.end, end);
      const covered: number = cue.ratio(closed) - cue.ratio(cursor);
      segments.push({
        gait: cue.gait,
        seconds: closed - cursor,
        distance: cue.distance * covered,
        turn: (cue.turn * covered) / 180,
      });
      cursor = closed;
      gait = cue.gait;
    }
    hold(end);
    return segments;
  }
  if (cues.some((cue, index) =>
    !Number.isFinite(cue.start) ||
    !Number.isFinite(cue.end) ||
    cue.start < (cues[index - 1]?.end ?? 0) ||
    cue.end <= cue.start,
  )) return Object.assign(traverse, {
    prepareFold: <Value>(
      start: Value,
      add: (value: Value, segment: IAutoMovieFormationCadenceSegment) => Value,
    ) => (t: number): Value => traverse(t).reduce(add, start),
  });

  const prefix: (() => IAutoMovieFormationCadenceSegment)[] = [];
  let cursor = 0;
  let gait: string | null = null;
  const prepared = cues.map((cue) => {
    if (cue.start > cursor) {
      const gap: IAutoMovieFormationCadenceSegment = {
        gait,
        seconds: cue.start - cursor,
        distance: 0,
        turn: 0,
      };
      prefix.push(() => ({ ...gap }));
    }
    const throughGap = prefix.length;
    let sample: (t: number) => IAutoMovieFormationCadenceSegment;
    try {
      const startRatio = cue.ratio(cue.start);
      sample = (t) => {
        const covered = cue.ratio(t) - startRatio;
        return {
          gait: cue.gait,
          seconds: t - cue.start,
          distance: cue.distance * covered,
          turn: (cue.turn * covered) / 180,
        };
      };
      const settled = sample(cue.end);
      prefix.push(() => ({ ...settled }));
    } catch (error) {
      sample = (): never => { throw error; };
      prefix.push(() => sample(cue.end));
    }
    cursor = cue.end;
    gait = cue.gait;
    return { ...cue, throughGap, throughCue: prefix.length, sample };
  });
  const firstIncomplete = prepareFirstAfter(
    prepared.length,
    (index) => prepared[index]!.end,
  );
  function select(t: number): {
    complete: number;
    tail: (() => IAutoMovieFormationCadenceSegment) | undefined;
  } {
    const end = Math.max(0, t);
    const index = firstIncomplete(end);
    const next = prepared[index];
    const prior = prepared[index - 1];
    const complete = next !== undefined && next.start < end
      ? next.throughGap
      : (prior?.throughCue ?? 0);
    if (next !== undefined && next.start < end)
      return { complete, tail: () => next.sample(end) };
    if (end > (prior?.end ?? 0))
      return { complete, tail: () => ({
        gait: prior?.gait ?? null,
        seconds: end - (prior?.end ?? 0),
        distance: 0,
        turn: 0,
      }) };
    return { complete, tail: undefined };
  }
  const read = (t: number): IAutoMovieFormationCadenceSegment[] => {
    if (Number.isNaN(t)) return traverse(t);
    const { complete, tail } = select(t);
    const segments = prefix.slice(0, complete).map((read) => read());
    if (tail !== undefined) segments.push(tail());
    return segments;
  };
  return Object.assign(read, {
    prepareFold: <Value>(
      start: Value,
      add: (value: Value, segment: IAutoMovieFormationCadenceSegment) => Value,
    ) => {
      const folded: (() => Value)[] = [() => start];
      for (const read of prefix) {
        try {
          const value = add(folded[folded.length - 1]!(), read());
          folded.push(() => value);
        } catch (error) {
          folded.push((): never => { throw error; });
        }
      }
      return (t: number): Value => {
        if (Number.isNaN(t)) return traverse(t).reduce(add, start);
        const { complete, tail } = select(t);
        const value = folded[complete]!();
        return tail === undefined ? value : add(value, tail());
      };
    },
  });
}
