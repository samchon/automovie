import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ICurveTerm } from "./ICurveTerm";
import type { ILaidTrack } from "./ILaidTrack";
import type { ITrack } from "./ITrack";
import { bowTurn } from "./bowTurn";
import { buildStepSystem } from "./buildStepSystem";
import { earlyLead } from "./earlyLead";
import { meetTurn } from "./meetTurn";
import { passThrough } from "./passThrough";
import { placeEarlyStep } from "./placeEarlyStep";
import { placeRate } from "./placeRate";
import { placeRunOut } from "./placeRunOut";
import { placeStep } from "./placeStep";
import { prepareTermSum } from "./prepareTermSum";
import { shareForWay } from "./shareForWay";
import { solveSizes } from "./solveSizes";
import { stepProduct } from "./stepProduct";
import { tellApproach } from "./tellApproach";
import { writeSum } from "./writeSum";

/**
 * Rounds of shares and sizes. The sum is exact after each, and a second one leaves less
 * than 0.001 of the rate to the second term in 95 of 100 cases in which one step can give
 * it. More rounds only move it from one term to the other.
 */
const ROUNDS = 2;

/** Times the mean speed from which a coordinate would go far back to gain it. */
const MOST_SPEED = 3;

/** Share of that speed at which a target is met that asked for more. */
const BELOW = 1 - AutoMovieGeometryMath.pow(2, -20);

/** Share of a size below which a second term is the rounding of the system. */
const ROUNDING = AutoMovieGeometryMath.pow(2, -40);

/**
 * Lay one track through its targets: one eased step for each, whose sizes are solved
 * together so that all are met.
 *
 * A target whose speed no movement can have is met with the greatest one, and movements that
 * overlap too far to decide their sizes follow one another. Both are told.
 *
 * @param track One with a target at least.
 * @param held Targets at which the next movement waits until this one is over, by their place in the track.
 * @param work Charged an attempt before the track is laid, also when it is laid again, and each of its parts before it is calculated.
 *
 * @reference E. A. Henis, T. Flash, "A Computational Mechanism to Account for Averaged Modified Hand Trajectories", NIPS 4, 1991, https://papers.neurips.cc/paper_files/paper/1991/file/7d04bbbe5494ae9d2f5a76aa1c00fa2f-Paper.pdf, section 2.1: two point-to-point movements that begin at different seconds are added, and the first runs to its intended end. Departure: any number of them, each a step of three cubics, whose sizes are solved so that every target is met at its second.
 */
export function layTrack(
  track: ITrack,
  held: ReadonlySet<number>,
  findings: StagedFinding[],
  work?: IAutoMovieWorkObserver,
): ILaidTrack {
  work?.debit("attempts");
  const { start } = track;
  const targets: ITrack.ITarget[] = [...track.targets];
  const width: number = track.value.length;
  const every: readonly number[] = targets.map((_, k) => k);
  const dot = (a: Float64Array, b: Float64Array): number => a.reduce(
    (sum, value, c) => sum + value * b[c]!,
    0,
  );

  // What is known before any size is.
  const known: ICurveTerm[] = [
    ...track.over,
    ...targets.flatMap((target) => target.beside),
  ];
  if (track.rate.some((rate) => rate !== 0)) {
    known.push(placeRunOut(start, targets[0]!.second - start, track.rate));
  }
  const readKnown = prepareTermSum(known, width, work);
  const initial = readKnown(start, "right").values;
  const met = targets.map((target) => readKnown(target.second, "left"));
  const apart = (
    minus: (k: number) => Float64Array,
    first: Float64Array,
  ): readonly Float64Array[] =>
    targets.map((target, k) =>
      target.value.map(
        (value, c) => value - minus(k)[c]! - (k === 0 ? track.value[c]! - first[c]! : targets[k - 1]!.value[c]! - minus(k - 1)[c]!),
      ),
    );
  const ways: readonly Float64Array[] = apart(
    (k) => met[k]!.values,
    initial,
  );

  // A plain rest cannot give any of its distance to a later step. Keep later
  // starts behind it too. A stated rate, passage or running term may require motion.
  // A target that states a rest ends its movement as well. A step that began
  // before it would have to be undone there first.
  let wait = start;
  const begins: number[] = targets.map((target, k) => {
    if (targets[k - 1]?.rate?.every((rate) => rate === 0)) wait = targets[k - 1]!.second;
    const begin = Math.max(wait, target.time.begin);
    if (known.length === 0 && target.through.length === 0 &&
        !target.rate?.some((rate) => rate !== 0) &&
        !targets[k - 1]?.rate?.some((rate) => rate !== 0) &&
        (targets[k - 1]?.time.share ?? 1) === 1 && ways[k]!.every((value) => value === 0))
      wait = target.second;
    return begin;
  });
  // A rate relative to a moving bearer can require a reversal even on
  // a forward approach in the world. Its chord cannot bound that rate.
  // With no additions or initial run-out, ways already excludes exactly
  // the running curves. Only a stated world rate can need another sum.
  let plain: readonly Float64Array[] | undefined = known.length === track.over.length ? ways : undefined;
  for (const k of every) {
    if (track.in === "bearer") break;
    const { number, rate, second } = targets[k]!;
    if (rate === null) continue;
    if (plain === undefined) {
      const readOver = prepareTermSum(track.over, width, work);
      const first = readOver(start, "right").values;
      const running = targets.map((target) => readOver(target.second, "left").values);
      plain = apart((i) => running[i]!, first);
    }
    const along: number = dot(rate.map((value, c) => value - met[k]!.rates[c]!), plain[k]!);
    const length: number = dot(plain[k]!, plain[k]!);
    const seconds: number = second - begins[k]!;
    if (
      length <= track.tolerance * track.tolerance ||
      along * seconds < MOST_SPEED * length
    )
      continue;
    const share: number = (BELOW * MOST_SPEED * length) / (along * seconds);
    targets[k] =
      { ...targets[k]!, rate: rate.map((value, c) => met[k]!.rates[c]! + share * (value - met[k]!.rates[c]!)) };
    findings.push(tellApproach({
      kind: "missed",
      value: along / Math.sqrt(length),
      expected: `A speed below ${MOST_SPEED} times the mean one, ${(MOST_SPEED * Math.sqrt(length)) / seconds} here`,
      reason: `${track.name} shall meet the target at ${second} s with a speed of ${along / Math.sqrt(length)} on a way of ${Math.sqrt(length)} in ${seconds} s. It would first have to go back for that, so it meets it with ${share} of the speed.`,
      fix: `Let its movement take less than ${(MOST_SPEED * length) / along} s, make its way longer or lower the speed.`,
    }, number));
  }

  const turns: readonly number[] = every.filter(
    (k) => k + 1 < targets.length && !targets[k]!.rate && dot(ways[k]!, ways[k + 1]!) < 0,
  );
  const leads: readonly number[] = every.map((k) =>
    k + 1 < targets.length && !held.has(k)
      ? Math.max(0, targets[k]!.second - begins[k + 1]!)
      : 0,
  );
  for (const k of held)
    begins[k +
    1] =
    Math.max(begins[k + 1]!, targets[k]!.second);
  const turning = new Set(turns);
  const occupied = new Set<number>();
  if (turns.length && known.length > track.over.length) {
    const over = new Set(track.over);
    const additions = known.slice(track.over.length).filter((term) => !over.has(term))
      .sort((a, b) => a.times[0]! - b.times[0]!);
    let next = 0;
    let end = -Infinity;
    for (const k of turns) {
      const second = targets[k]!.second;
      while (next < additions.length && additions[next]!.times[0]! < second)
        end = Math.max(end, additions[next++]!.times.at(-1)!);
      if (end > second) occupied.add(k);
    }
  }
  const shares: number[] = targets.map((target) => target.time.share ?? 1);
  const asked: (Float64Array | null)[] = targets.map(
    (target, k) => target.rate && target.rate.map((value, c) => value - met[k]!.rates[c]!),
  );
  /**
   * Seconds from a target to the next one, where all that belongs to the first has to be over by then.
   * That is so at a turn and before a target at which the coordinate comes to rest. One with a rate of its
   * own, or one that the next movement passes, is solved with whatever still runs there.
   */
  const roomBehind = (k: number): number => {
    const next = targets[k + 1];
    if (next === undefined) return Infinity;
    const rests: boolean = asked[k + 1] === null && (next.time.share ?? 1) === 1 &&
      (k + 2 >= targets.length || begins[k + 2]! >= next.second);
    return turning.has(k) || rests ? next.second - targets[k]!.second : Infinity;
  };
  let sizes: readonly Float64Array[] = ways;
  let extra: (Float64Array | null)[] = every.map(() => null);
  let terms: ICurveTerm[] = [];
  // Without a turn, a requested rate or an early start, no solved size changes the next system.
  const rounds: number = turns.length === 0 && asked.every((rate) => rate === null) && leads.every((
    lead,
  ) => lead === 0)
    ? 1
    : ROUNDS;
  for (let round: number = 0; round < rounds; ++round) {
    work?.debit("operations", targets.length * width);
    for (const k of every) {
      const { second, step, time } = targets[k]!;
      const seconds: number = second - begins[k]!;
      const next = targets[k + 1];
      if (turning.has(k)) {
        const busy: boolean = occupied.has(k);
        if (!busy) {
          const unit: number = Math.sqrt(dot(ways[k]!, ways[k]!));
          const { share, lead } = meetTurn(
            { step, seconds, size: Math.abs(dot(sizes[k]!, ways[k]!)) / unit },
            {
              step: next!.step,
              seconds: next!.second - second,
              size: Math.abs(dot(sizes[k + 1]!, ways[k]!)) / unit,
              share: shares[k + 1]!,
            },
            leads[k]!,
          );
          shares[k] = share;
          if (leads[k]! > 0) begins[k + 1] = second - lead;
        }
        asked[k] =
          busy || shares[k]! < 1 ? met[k]!.rates.map((rate) => -rate) : null;
        continue;
      }
      // Only a second term actually used by the track calls for a new share.
      if (asked[k] && time.share === null && (round === 0 || extra[k] !== null))
        shares[k] = shareForWay(
          step,
          sizes[k]!,
          round === 0
            ? asked[k]!.map((rate) => rate * seconds)
            : sizes[k]!.map((size, c) => size * stepProduct(step, shares[k]!) + (extra[k]?.[c] ?? 0)),
          // A smaller share runs on for longer.
          Math.max(time.least ?? step.low, seconds / (seconds + roomBehind(k))),
        );
      if (next && leads[k]! > 0) {
        const square = dot(ways[k]!, ways[k]!);
        const ratio = square === 0 ? 0 : dot(ways[k]!, ways[k + 1]!) / square;
        begins[k +
          1] =
          second - earlyLead(next.step, shares[k + 1]!, next.second - second, leads[k]!, ratio);
      }
    }

    // One unknown for each size and one for each rate, in the order of the targets.
    const one: Float64Array = Float64Array.of(1);
    const columns = every.flatMap((k) => {
      const { step, second, time } = targets[k]!;
      const place: typeof placeStep = time.least !== undefined && shares[k]! < step.low
        ? placeEarlyStep
        : placeStep;
      const move = {
        k,
        rate: false,
        parts: [place(step, begins[k]!, second - begins[k]!, shares[k]!, one)],
      };
      if (!asked[k]) return [move];
      // The adjustment that gives a target its rate lasts as long
      // after it as before it. End it by the next target so that it
      // cannot move an otherwise resting joint through that target.
      // Its unit stays the rate times the seconds of the movement.
      const span = second - begins[k]!;
      const room = Math.min(span, roomBehind(k));
      const parts = placeRate(step, second - room, room, Float64Array.of(room / span));
      return [move, { k, rate: true, parts }];
    });
    const { rows, right, band, index } = buildStepSystem(
      targets,
      columns,
      begins,
      ways,
      asked,
      work,
    );
    const solved = solveSizes(rows, right, band, work);
    if (typeof solved === "number") {
      const { number, second } = targets[columns[solved]!.k]!;
      // Movements that follow one another always decide their sizes, at the latest without a speed.
      const waits: ReadonlySet<number> = new Set(every.slice(0, -1));
      const isApart: boolean = [...waits].every((k) => held.has(k));
      findings.push(tellApproach({
        kind: "undecided",
        value: second,
        expected: "Movements that overlap less",
        reason: `The movements of ${track.name} overlap so far at the target at ${second} s that its value and speed do not decide their sizes. ${isApart ? "It passes its targets without the asked speeds." : "Each begins when the one before is over."}`,
        fix: "Begin the next movement later, or leave the speed at one of the targets open.",
      }, number));
      return layTrack(
        isApart
          ? {
              ...track,
              targets: targets.map((target) => ({ ...target, rate: null })),
            }
          : track,
        waits,
        findings,
        work,
      );
    }
    extra = every.map(() => null);
    sizes = index.map((row) => solved[row]!);
    terms = [...known];
    columns.forEach(({ k, rate, parts }, column) => {
      const size: Float64Array = solved[column]!;
      const most: number = Math.max(
        ...sizes[k]!.map(Math.abs),
        ...(asked[k] ?? []).map((value) => Math.abs(value) * (targets[k]!.second - begins[k]!)),
      );
      if (
        size.every((value) => Math.abs(value) <= (rate ? ROUNDING * most : 0))
      )
        return;
      if (rate) extra[k] = size;
      for (const part of parts)
        terms.push({ ...part, sizes: size.map((value) => value * part.sizes[0]!) });
    });
  }

  const anchors = [{ second: start, value: track.value }, ...targets];
  let readPassage: ReturnType<typeof prepareTermSum> | undefined;
  for (const k of every) {
    const { bows, through, number, step, time, second, value } = targets[k]!;
    if (bows) {
      // A spline fitted across a wait can turn before the chord moves.
      // A running curve or an overlapping step can start the turn earlier.
      const anchor = anchors[k]!.second;
      work?.debit("operations", terms.length);
      let begin = Math.max(anchor, begins[k]!);
      for (const term of terms) {
        if (begin === anchor) break;
        const { times } = term;
        if (times[0]! >= begin || times.at(-1)! <= anchor || !term.sizes.some((size) => size !== 0))
          continue;
        const { coefficients } = term;
        for (let i = 0; i + 1 < times.length && times[i]! < begin; ++i) {
          if (times[i + 1]! <= anchor) continue;
          const at = 4 * i;
          if (coefficients[at + 1] || coefficients[at + 2] || coefficients[at + 3]) {
            begin = Math.max(anchor, times[i]!);
            break;
          }
        }
      }
      terms.push(
        ...bowTurn(
          terms,
          begin,
          second,
          unitOf(anchors[k]!.value),
          value,
          track.tolerance,
          work,
        ),
      );
    }
    if (through.length === 0) continue;
    const from: number = Math.max(anchors[k]!.second, time.begin);
    const whole: number = (second - time.begin) / (time.share ?? 1);
    readPassage ??= prepareTermSum(terms, width, work);
    const read = readPassage;
    const base: Float64Array = read(anchors[k]!.second, "right").values;
    const missing = through.map((one) => {
      const now: Float64Array = read(one.second, "right").values;
      return {
        second: one.second,
        value: one.value.map(
          (wanted, c) => wanted - (anchors[k]!.value[c]! + now[c]! - base[c]!),
        ),
      };
    });
    // Before it begins it stands, and a pose that has it there asks for nothing.
    const early = missing.find(
      (one) => one.second <= from && dot(one.value, one.value) > track.tolerance * track.tolerance,
    );
    if (early !== undefined)
      findings.push(tellApproach({
        kind: "conflict",
        value: early.second,
        expected: `A pose behind ${from} s, where its movement begins`,
        reason: `${track.name} shall pass a pose at ${early.second} s on its way to the target at ${second} s, and it does not move before ${from} s. It goes without that pose.`,
        fix: "Begin its movement earlier, or leave it in that pose where it is.",
      }, number));
    const passed = missing.filter((one) => one.second > from);
    if (!passed.some((one) => one.value.some((part) => part !== 0))) continue;
    const spline = passThrough(
      from,
      passed.map((one) => one.second),
      second,
      [time.begin + whole * step.times[1]!, time.begin + whole * step.times[2]!],
      passed.map((one) => one.value),
      work,
    );
    if (spline.length !== 0) terms.push(...spline);
    else findings.push(tellApproach({
      kind: "undecided",
      value: passed.map((one) => one.second),
      expected: "Space for a distinct bend on either side of the intermediate poses and finite cubic pieces",
      reason: `${track.name} cannot represent the bends of its passage from ${from} to ${second} s at this precision. It keeps the two targets without the passage.`,
      fix: "Move the intermediate poses farther apart and away from the ends.",
    }, number));
  }
  const moving: boolean = terms.some(
    (term) => term.times.at(-1)! > start && term.sizes.some((size) => size !== 0),
  );
  return {
    curve: moving || track.kind !== "scalar"
      ? writeSum(track.kind, anchors, terms, targets.at(-1)!.time.stop, work)
      : null,
    turns,
  };
}

/** Numbers of an attitude at unit length. Those that still run need not have it. */
function unitOf(value: Float64Array): Float64Array {
  const length: number = Math.sqrt(
    value.reduce((sum, one) => sum + one * one, 0),
  );
  return value.map((one) => one / length);
}
