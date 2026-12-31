import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassAsked } from "../mass-leading/IMassAsked";
import { findPieces } from "../pose-joining/findPieces";
import { sameInput } from "../span-recalling/sameInput";
import type { IStrike } from "./IStrike";
import { impactsAt } from "./impactsAt";
import { strikesAt } from "./strikesAt";

/**
 * Resolve a world strike against the flight that actually brings its other link there.
 *
 * A first way interpolates towards a later wish even before the blow. Its position
 * and speed at contact can therefore both be wrong. A free mass arrives from its
 * own initial state and preceding forces. A push at this second cannot change
 * that incoming flight. Keep its answer and renew only the later impacts when
 * the incoming flight changes a push, a joint rate or a finding.
 */
export function prepareIncoming(timed: ITimed, asked: readonly IMassAsked[]) {
  const strikes = strikesAt(timed);
  const receivers = new Map<number, Set<number>>();
  for (const [second, at] of strikes)
    for (const { kind, b, answers } of at) {
      if (kind !== "goal" || b.frame !== null || !answers[1] ||
        !asked.some(({ body, isLed, interval, until }) =>
          isLed && body === b.body && interval.start < second &&
          second < interval.end && second < (until ?? Infinity))) continue;
      const bodies = receivers.get(second) ?? new Set<number>();
      bodies.add(b.body);
      receivers.set(second, bodies);
    }
  if (receivers.size === 0) return { strikes, read: impactsAt, advance: null, at: null };

  const settled = new Map<number, IReading>();
  const pending = new Map<number, IReading>();
  const at = (second: number): IReading | undefined =>
    settled.get(second) ?? pending.get(second);

  const read: typeof impactsAt = (now, pieces, at) => {
    const second = at[0]!.second;
    const known = settled.get(second);
    if (known) return known.answer;
    const answer = impactsAt(now, pieces, at);
    pending.set(second, { pieces, answer });
    return answer;
  };

  const advance = (now: ITimed, movement: IMovement): boolean => {
    const flownAt = findPieces.reader(movement.pieces);
    let previous: readonly IAutoMovieResolvedPieces[] | undefined;
    let beforeAt = flownAt;
    for (const [second, reading] of pending) {
      settled.set(second, reading);
      const { pieces, answer } = reading;
      const bodies = receivers.get(second);
      if (!bodies) continue;
      const incoming = new Map<IAutoMovieResolvedPieces, IAutoMovieResolvedPieces>();
      for (const body of bodies) {
        if (!movement.masses.some(({ leads, load, interval, bodies }) =>
          leads && load === null && bodies.length === 1 && bodies[0] === body &&
          interval.start < second && second <= interval.end)) continue;
        if (pieces === movement.pieces) continue;
        if (previous !== pieces) {
          previous = pieces;
          beforeAt = findPieces.reader(pieces);
        }
        const before = beforeAt(body, second, "left");
        const flown = flownAt(body, second, "left");
        if (!before || !flown || before === flown || before.holder !== -1 || flown.holder !== -1) continue;
        const pose = (source: readonly IAutoMovieResolvedPieces[]) => readPose({
          framePieces: source === movement.pieces ? flownAt : beforeAt,
          passes: now.passes, staging: now.staging, pieces: source, bodies: [body], second, side: "left",
        });
        if (!sameInput(pose(pieces), pose(movement.pieces))) incoming.set(before, flown);
      }
      if (incoming.size === 0) continue;
      // Keep the original approach behind the cut. A goal for a hand, for
      // instance, still needs the place its posed joints give it there.
      const corrected = pieces.flatMap((piece): readonly IAutoMovieResolvedPieces[] => {
        const flown = incoming.get(piece);
        if (!flown) return [piece];
        const { start, end } = piece.interval;
        const begin = Math.max(start, flown.interval.start);
        return [
          ...(start < begin ? [{ ...piece, interval: { start, end: begin } }] : []),
          { ...flown, interval: { start: begin, end: second } },
          ...(second < end ? [{ ...piece, interval: { start: second, end } }] : []),
        ];
      });
      const at: readonly IStrike[] = strikes.get(second)!;
      const actual = impactsAt(now, corrected, at);
      if (sameInput(actual, answer)) continue;
      settled.set(second, { pieces: corrected, answer: actual });
      pending.clear();
      return true;
    }
    return false;
  };
  return { strikes, read, advance, at };
}

/** Both the momentum change and its lever arm belong to the same incoming pose. */
interface IReading {
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly answer: ReturnType<typeof impactsAt>;
}
