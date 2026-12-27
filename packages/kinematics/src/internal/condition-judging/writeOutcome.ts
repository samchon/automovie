import type {
  IAutoMovieJudgement,
  IAutoMovieMotionInterval,
  IAutoMovieStagingOutcomeUndecided,
} from "@automovie/interface";

import type { IJudgedLeaf } from "./IJudgedLeaf";
import type { IJudgedWindow } from "./IJudgedWindow";
import type { ILeafPart } from "./ILeafPart";
import { answerMiss } from "./answerMiss";
import { findWorst } from "./findWorst";

/**
 * Write the answer of neighbouring windows that the same leaves decide in the same way.
 *
 * @param before What is known of the leaves before the first window, or `null`.
 * @param deciding Numbers of the deciding leaves.
 */
export function writeOutcome(
  windows: readonly IJudgedWindow[],
  before: IJudgedWindow["parts"] | null,
  leaves: readonly IJudgedLeaf[],
  deciding: readonly number[],
  shortest: number,
): IAutoMovieJudgement.IWindow {
  const answer = summarize(windows, before, leaves, deciding, shortest);
  let hidden: IAutoMovieStagingOutcomeUndecided[] | undefined;
  let seen: Set<NonNullable<ILeafPart["local"]>> | undefined;
  for (const { parts, interval } of windows)
    for (const index of deciding) {
      const leaf = leaves[index]!;
      const evidence = parts[index]?.hidden;
      if (!evidence) continue;
      for (const local of evidence) {
        if (seen?.has(local)) continue;
        seen ??= new Set();
        seen.add(local);
        (hidden ??= []).push({
          type: "undecided", termination: "stalled", local,
          reason: "The motion clock cannot represent another local violation.",
          witness: {
            task: `measure ${leaf.measure}`, interval, unit: leaf.unit, bound: leaf.tolerance,
            ...(local.extreme === undefined ? {} : { measured: Math.abs(local.extreme[1]) }),
          },
        });
      }
    }
  return hidden ? { ...answer, hidden } : answer;
}

function summarize(
  windows: readonly IJudgedWindow[],
  before: IJudgedWindow["parts"] | null,
  leaves: readonly IJudgedLeaf[],
  deciding: readonly number[],
  shortest: number,
): IAutoMovieJudgement.IWindow {
  const spans: readonly IAutoMovieMotionInterval[] = windows.map(
    (one) => one.interval,
  );
  const interval: IAutoMovieMotionInterval = {
    start: spans[0]!.start,
    end: spans.at(-1)!.end,
  };
  const partOf = (leaf: number): ILeafPart | null => windows[0]!.parts[leaf]!;
  const answer: boolean | null = answerMiss(windows[0]!.miss);
  if (answer === null) {
    const lacking: number | undefined = deciding.find(
      (leaf) => partOf(leaf)?.missing,
    );
    if (lacking !== undefined)
      return { interval, measure: leaves[lacking]!.measure, worst: null, outcome: { type: "untested", missing: partOf(lacking)!.missing! } };
    const hidden: number | undefined = deciding.find((leaf) => partOf(leaf)?.local !== undefined);
    if (hidden !== undefined) {
      const local = partOf(hidden)!.local!;
      const leaf: IJudgedLeaf = leaves[hidden]!;
      return {
        interval, measure: leaf.measure, worst: null,
        outcome: {
          type: "undecided", termination: "stalled", local,
          reason: local.crossings.length > 0
            ? "The motion clock cannot represent the local crossing or extremum."
            : "The continuous comparison has no representable witness with a measurable difference.",
          witness: {
            task: `measure ${leaf.measure}`, interval, unit: leaf.unit, bound: leaf.tolerance,
            ...(local.extreme === undefined ? {} : { measured: Math.abs(local.extreme[1]) }),
          },
        },
      };
    }
    const stopped: number | undefined = deciding.find((leaf) => partOf(leaf)?.stalled !== undefined);
    if (stopped !== undefined) {
      const leaf: IJudgedLeaf = leaves[stopped]!;
      return {
        interval, measure: leaf.measure, worst: null,
        outcome: {
          type: "undecided", termination: "stalled", reason: partOf(stopped)!.stalled!,
          witness: { task: `measure ${leaf.measure}`, interval, unit: leaf.unit, bound: leaf.tolerance },
        },
      };
    }
    const open: IJudgedLeaf = leaves[deciding[0]!]!;
    return {
      interval,
      measure: open.measure,
      worst: interval.start,
      outcome: {
        type: "undecided",
        reason: "The bounds of the measure lie on both sides of what is asked, and the span is as short as the tolerance of time.",
        termination: "exhausted",
        witness: {
          task: `measure ${open.measure}`,
          unit: open.unit,
          interval,
          measured: Math.max(...windows.map((one) => one.parts[deciding[0]!]?.miss.most ?? 0)) * open.tolerance,
          bound: open.tolerance,
        },
      },
    };
  }

  const worst = deciding
    .filter((leaf) => leaves[leaf]!.measure !== null)
    .map((leaf) => ({ leaf: leaves[leaf]!, ...findWorst(leaves[leaf]!, spans, before?.[leaf] ?? null, shortest) }));
  const most = worst.reduce<(typeof worst)[number] | null>(
    (one, other) => (one && one.miss >= other.miss ? one : other),
    null,
  );
  // Something that is there or not has no size. Where it is broken, it is so for the whole window.
  if (!most)
    return answer
      ? { interval, measure: null, worst: interval.start, outcome: { type: "met", remains: { value: 0, unit: "s" }, by: "proof" } }
      : { interval, measure: null, worst: interval.start, outcome: { type: "nearest", remains: { value: interval.end - interval.start, unit: "s" }, against: [] } };
  const remains = {
    value: most.miss * most.leaf.tolerance,
    unit: most.leaf.unit,
  };
  return {
    interval,
    measure: most.leaf.measure,
    worst: most.second,
    outcome: answer
      ? {
          type: "met",
          remains,
          by: worst.every(({ by }) => by === "proof") ? "proof" : "samples",
        }
      : { type: "nearest", remains, against: [] },
  };
}
