import { AutoMoviePhysicsClearanceProof } from "@automovie/physics";
import type { IAutoMovieMotionInterval, IAutoMovieStagingOutcome } from "@automovie/interface";

import { openMeasure } from "../motion-measuring/openMeasure";
import type { IAskedPair } from "./IAskedPair";
import type { IPairFinding } from "./IPairFinding";
import type { IPlacedUnits } from "./IPlacedUnits";
import { listedGap } from "./listedGap";

/** Greatest number of poses that one proof may place. It guards against a wrong declaration and never makes a pair clear. */
const POSES: number = 100_000;

/** What was found of one pair over a part of the time. */
export interface IProvenPair extends Pick<IPairFinding, "interval" | "least" | "worst" | "outcome"> {
  readonly pair: IAskedPair;
}

/**
 * Prove what each pair keeps over a time, and tell those that break it, that nobody could
 * decide and that came near.
 *
 * First each pair is asked for the wider distance from which on it is told. Most pairs keep it
 * and are done with one proof.
 *
 * @param time The tolerance of time.
 */
export function provePairs(placed: IPlacedUnits, asked: readonly IAskedPair[], interval: IAutoMovieMotionInterval, time: number): readonly IProvenPair[] {
  const cuts: readonly number[] = [interval.start, ...placed.jumps, interval.end];
  const slacks: readonly number[] = [...new Set(asked.map(({ law }) => law.slack))];
  return slacks.flatMap((slack) => {
    const pairs: readonly IAskedPair[] = asked.filter(({ law }) => law.slack === slack);
    return cuts.slice(1).flatMap((end, index) => proveSpan(placed, pairs, { start: cuts[index]!, end }, slack, time));
  });
}

function proveSpan(placed: IPlacedUnits, pairs: readonly IAskedPair[], interval: IAutoMovieMotionInterval, slack: number, time: number): readonly IProvenPair[] {
  const { bend, bodies, place, slots, vary } = placed;
  const prove = (of: readonly IAskedPair[], gapOf: (pair: IAskedPair) => number): readonly AutoMoviePhysicsClearanceProof.IAnswer[] | string => {
    if (of.length === 0) return [];
    const answers = AutoMoviePhysicsClearanceProof.prove({
      bodies, place, vary, bend, slack,
      pairs: of.map((pair) => {
        const { isFirstInside, type } = pair.law;
        const [a, b] = type === "inside" && !isFirstInside ? [pair.b, pair.a] : [pair.a, pair.b];
        return { type: type === "inside" ? "inside" : "apart", a: slots[a]!, b: slots[b]!, gap: gapOf(pair) };
      }),
      domain: [{ from: interval.start, to: interval.end }],
      resolution: Float64Array.of(time), until: "whole", most: POSES,
    });
    return answers.success ? answers.value : openMeasure(answers).missing;
  };
  const untested = (pair: IAskedPair, missing: string): IProvenPair => ({ pair, interval, least: null, worst: null, outcome: { type: "untested", missing } });

  const wide = prove(pairs, ({ law }) => listedGap(law));
  if (typeof wide === "string") return pairs.map((pair) => untested(pair, wide));
  const near: readonly (readonly [IAskedPair, AutoMoviePhysicsClearanceProof.IAnswer])[] = wide
    .filter(({ type }) => type !== "clear")
    .map((answer) => [pairs[answer.pair]!, answer]);
  const exact = prove(near.map(([pair]) => pair), ({ law }) => law.gap);
  return near.flatMap(([pair, first], index): readonly IProvenPair[] => {
    if (typeof exact === "string") return [untested(pair, exact)];
    const answer = exact[index]!;
    if (answer.type === "untested") return [untested(pair, answer.reason ?? "distance of these solids")];
    if (answer.type === "clear")
      return first.spans.flatMap((span) =>
        span.worst ? [writeSpan(pair, span, { type: "met", remains: { value: 0, unit: "m" }, by: "proof" })] : []);
    return answer.spans.length === 0
      ? [{ pair, interval, least: null, worst: null, outcome: undecided(pair, answer, interval) }]
      : answer.spans.map((span) =>
          span.worst
            ? writeSpan(pair, span, { type: "nearest", remains: { value: pair.law.gap - span.worst.distance, unit: "m" }, against: [] })
            : writeSpan(pair, span, undecided(pair, answer, spanInterval(span))));
  });
}

function writeSpan(pair: IAskedPair, span: AutoMoviePhysicsClearanceProof.ISpan, outcome: IAutoMovieStagingOutcome): IProvenPair {
  return { pair, interval: spanInterval(span), least: span.worst && span.worst.distance, worst: span.worst && span.worst.at[0]!, outcome };
}

function spanInterval({ from, to }: AutoMoviePhysicsClearanceProof.ISpan): IAutoMovieMotionInterval {
  return { start: from[0]!, end: to[0]! };
}

function undecided({ law }: IAskedPair, { least, reason }: AutoMoviePhysicsClearanceProof.IAnswer, interval: IAutoMovieMotionInterval): IAutoMovieStagingOutcome {
  return {
    type: "undecided",
    reason: reason ?? "The distance is known neither to keep its bound nor to miss it.",
    termination: "exhausted",
    // Without a proven distance nothing was measured, and the witness would tell a number that nobody has.
    ...(least > -Infinity ? { witness: { task: "distance of two solids", unit: "m", interval, measured: least, bound: law.gap } } : {}),
  };
}
