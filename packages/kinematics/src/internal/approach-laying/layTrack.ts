import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";
import type { ICurveTerm } from "./ICurveTerm";
import type { ILaidTrack } from "./ILaidTrack";
import type { ITrack } from "./ITrack";
import { earlyLead } from "./earlyLead";
import { meetTurn } from "./meetTurn";
import { placeHalf } from "./placeHalf";
import { placeRate } from "./placeRate";
import { placeRunOut } from "./placeRunOut";
import { placeStep } from "./placeStep";
import { shareForWay } from "./shareForWay";
import { solveSizes } from "./solveSizes";
import { stepShareAt } from "./stepShareAt";
import { stepProduct } from "./stepProduct";
import { sumTerms } from "./sumTerms";
import { writeSum } from "./writeSum";

const PRODUCER = "AutoMovieKinematicsApproachLaying.lay";

/**
 * Rounds of shares and sizes. The sum is exact after each, and a second one leaves less
 * than 0.001 of the rate to the second term in 95 of 100 cases in which one step can give
 * it. More rounds only move it from one term to the other.
 */
const ROUNDS = 2;

/** Times the mean speed from which a coordinate would go far back to gain it. */
const MOST_SPEED = 3;

/** Share of a size below which a second term is the rounding of the system. */
const ROUNDING = AutoMovieGeometryMath.pow(2, -40);

/**
 * Lay one track through its targets: one eased step for each, whose sizes are solved
 * together so that all are met.
 *
 * @param held Targets at which the next movement waits until this one is over.
 *
 * @reference E. A. Henis, T. Flash, "A Computational Mechanism to Account for Averaged Modified Hand Trajectories", NIPS 4, 1991, https://papers.neurips.cc/paper_files/paper/1991/file/7d04bbbe5494ae9d2f5a76aa1c00fa2f-Paper.pdf, section 2.1: two point-to-point movements that begin at different seconds are added, and the first runs to its intended end. Departure: any number of them, each a step of three cubics, whose sizes are solved so that every target is met at its second.
 */
export function layTrack(track: ITrack, held: ReadonlySet<number>): IAutoMovieStagingResult<ILaidTrack> {
  const { targets, start } = track;
  const width: number = track.value.length;
  const every: readonly number[] = targets.map((_, k) => k);
  const dot = (a: Float64Array, b: Float64Array): number => a.reduce((sum, value, c) => sum + value * b[c]!, 0);

  // What is known before any size is.
  const known: ICurveTerm[] = [...track.over, ...targets.flatMap((target) => target.beside)];
  if (track.rate.some((rate) => rate !== 0)) known.push(placeRunOut(start, targets[0]!.second - start, track.rate));
  const met = targets.map((target) => sumTerms(known, width, target.second, "left"));
  const apart = (minus: (k: number) => Float64Array, first: Float64Array): readonly Float64Array[] =>
    targets.map((target, k) =>
      target.value.map((value, c) => value - minus(k)[c]! - (k === 0 ? track.value[c]! - first[c]! : targets[k - 1]!.value[c]! - minus(k - 1)[c]!)));
  const ways: readonly Float64Array[] = apart((k) => met[k]!.values, sumTerms(known, width, start, "right").values);
  const running = targets.map((target) => sumTerms(track.over, width, target.second, "left"));
  const plain: readonly Float64Array[] = apart((k) => running[k]!.values, sumTerms(track.over, width, start, "right").values);

  const begins: number[] = targets.map((target) => target.time.begin);
  const late: number = every.find((k) => begins[k]! < start || begins[k]! >= targets[k]!.second) ?? -1;
  if (late !== -1)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: begins[late]!,
      expected: `A begin from ${start} s on and before ${targets[late]!.second} s`,
      reason: `The movement of ${track.name} to the target at ${targets[late]!.second} s begins at ${begins[late]!} s.`,
      fix: "Begin it later, or meet the target later.",
    }, ["targets", late]);
  for (const k of every) {
    const { rate, second } = targets[k]!;
    const along: number = rate ? dot(rate.map((value, c) => value - running[k]!.rates[c]!), plain[k]!) : 0;
    const length: number = dot(plain[k]!, plain[k]!);
    const seconds: number = second - begins[k]!;
    if (length <= track.tolerance ** 2 || along * seconds < MOST_SPEED * length) continue;
    return refuseWay(PRODUCER, {
      kind: "missed",
      value: along / Math.sqrt(length),
      expected: `A speed below ${MOST_SPEED} times the mean one, ${(MOST_SPEED * Math.sqrt(length)) / seconds} here`,
      reason: `${track.name} shall meet the target at ${second} s with a speed of ${along / Math.sqrt(length)} on a way of ${Math.sqrt(length)} in ${seconds} s. It would first have to go back for that.`,
      fix: `Let its movement take less than ${(MOST_SPEED * length) / along} s, make its way longer or lower the speed.`,
    }, ["targets", k]);
  }

  const turns: readonly number[] = every.filter((k) => k + 1 < targets.length && !targets[k]!.rate && dot(ways[k]!, ways[k + 1]!) < 0);
  const leads: readonly number[] = every.map((k) =>
    k + 1 < targets.length && !held.has(k) ? Math.max(0, targets[k]!.second - targets[k + 1]!.time.begin) : 0);
  for (const k of held) begins[k + 1] = Math.max(begins[k + 1]!, targets[k]!.second);
  const shares: number[] = targets.map((target) => target.time.share ?? 1);
  const asked: (Float64Array | null)[] = targets.map((target, k) => target.rate && target.rate.map((value, c) => value - met[k]!.rates[c]!));
  let sizes: readonly Float64Array[] = ways;
  let extra: (Float64Array | null)[] = every.map(() => null);
  let terms: ICurveTerm[] = [];
  for (let round: number = 0; round < ROUNDS; ++round) {
    for (const k of every) {
      const { second, step, time } = targets[k]!;
      const seconds: number = second - begins[k]!;
      const next = targets[k + 1];
      if (turns.includes(k)) {
        const busy: boolean = known.some((term) => !track.over.includes(term) && term.times[0]! < second && term.times.at(-1)! > second);
        if (!busy) {
          const unit: number = Math.sqrt(dot(ways[k]!, ways[k]!));
          const { share, lead } = meetTurn(
            { step, seconds, size: Math.abs(dot(sizes[k]!, ways[k]!)) / unit },
            { step: next!.step, seconds: next!.second - second, size: Math.abs(dot(sizes[k + 1]!, ways[k]!)) / unit, share: shares[k + 1]! },
            leads[k]!,
          );
          shares[k] = share;
          if (leads[k]! > 0) begins[k + 1] = second - lead;
        }
        asked[k] = busy || shares[k]! < 1 ? met[k]!.rates.map((rate) => -rate) : null;
        continue;
      }
      if (asked[k] && time.share === null)
        shares[k] = shareForWay(
          step,
          sizes[k]!,
          round === 0
            ? asked[k]!.map((rate) => rate * seconds)
            : sizes[k]!.map((size, c) => size * stepProduct(step, shares[k]!) + (extra[k]?.[c] ?? 0)),
        );
      if (next && leads[k]! > 0)
        begins[k + 1] = second - earlyLead(next.step, shares[k + 1]!, next.second - second, leads[k]!, dot(ways[k]!, ways[k + 1]!) / dot(ways[k]!, ways[k]!));
    }

    // One unknown for each size and one for each rate, in the order of the targets.
    const one: Float64Array = Float64Array.of(1);
    const columns = every.flatMap((k) => {
      const { step, second } = targets[k]!;
      const move = { k, rate: false, parts: [placeStep(step, begins[k]!, second - begins[k]!, shares[k]!, one)] };
      return asked[k] ? [move, { k, rate: true, parts: placeRate(step, begins[k]!, second - begins[k]!, one) }] : [move];
    });
    const rows: number[][] = [];
    const right: Float64Array[] = [];
    let before: readonly number[] = columns.map(() => 0);
    for (const k of every) {
      const read = columns.map(({ parts }) => sumTerms(parts, 1, targets[k]!.second, "left"));
      const values: readonly number[] = read.map((state) => state.values[0]!);
      rows.push(values.map((value, column) => value - before[column]!));
      right.push(ways[k]!.slice());
      before = values;
      if (!asked[k]) continue;
      const seconds: number = targets[k]!.second - begins[k]!;
      rows.push(read.map((state) => state.rates[0]! * seconds));
      right.push(asked[k]!.map((rate) => rate * seconds));
    }
    const solved = solveSizes(rows, right);
    if (typeof solved === "number")
      return refuseWay(PRODUCER, {
        kind: "undecided",
        value: targets[columns[solved]!.k]!.second,
        expected: "Movements that overlap less",
        reason: `The movements of ${track.name} overlap so far at the target at ${targets[columns[solved]!.k]!.second} s that its value and speed do not decide their sizes.`,
        fix: "Begin the next movement later, or leave the speed at one of the targets open.",
      }, ["targets", columns[solved]!.k]);
    extra = every.map(() => null);
    sizes = every.map((k) => solved[columns.findIndex((column) => column.k === k)]!);
    terms = [...known];
    columns.forEach(({ k, rate, parts }, column) => {
      const size: Float64Array = solved[column]!;
      const most: number = Math.max(...sizes[k]!.map(Math.abs), ...(asked[k] ?? []).map((value) => Math.abs(value) * (targets[k]!.second - begins[k]!)));
      if (rate) extra[k] = size;
      if (size.every((value) => Math.abs(value) <= (rate ? ROUNDING * most : 0))) return;
      for (const part of parts) terms.push({ ...part, sizes: size.map((value) => value * part.sizes[0]!) });
    });
  }

  const anchors = [{ second: start, value: track.value }, ...targets];
  for (const k of every) {
    const { half, step, time, second } = targets[k]!;
    if (!half) continue;
    const from: number = Math.max(anchors[k]!.second, time.begin);
    const whole: number = (second - time.begin) / (time.share ?? 1);
    const middle: number = time.begin + whole * stepShareAt(step, time.share ?? 1, 0.5);
    if (middle <= from)
      return refuseWay(PRODUCER, {
        kind: "conflict",
        value: middle,
        expected: `The middle of the way behind ${from} s`,
        reason: `The movement to the target at ${second} s has done half of its way at ${middle} s, before the target before it.`,
        fix: "Begin it later, or leave the pose half way out.",
      }, ["targets", k]);
    const [now, base] = [middle, anchors[k]!.second].map((at) => sumTerms(terms, width, at, "right").values);
    const missing: Float64Array = half.map((value, c) => value - (anchors[k]!.value[c]! + now![c]! - base![c]!));
    if (missing.some((value) => value !== 0))
      terms.push(placeHalf(from, middle, second, [time.begin + whole * step.times[1]!, time.begin + whole * step.times[2]!], missing));
  }
  const moving: boolean = terms.some((term) => term.times.at(-1)! > start && term.sizes.some((size) => size !== 0));
  return {
    success: true,
    value: {
      curve: moving || track.kind !== "scalar" ? writeSum(track.kind, anchors, terms, targets.at(-1)!.time.stop) : null,
      turns,
    },
  };
}
