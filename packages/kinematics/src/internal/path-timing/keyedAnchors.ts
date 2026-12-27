import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { stagedFinding } from "../staged-motion/stagedFinding";
import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { IKeyedAnchor } from "./IKeyedAnchor";
import { PLACE_ROUNDING } from "./PLACE_ROUNDING";
import { keyedPart } from "./keyedPart";
import { refusePath } from "./refusePath";

/**
 * The begin of a keyed way and its marks, each with the pause that is stated there.
 *
 * A mark at a rest is passed at speed 0. A mark at the end is the end itself and has its
 * speed. A mark that the way has already passed is left out and told, and so is a speed that
 * contradicts a rest or the end.
 */
export function keyedAnchors({
  marks,
  rests,
  start,
  end,
}: Pick<AutoMovieKinematicsPathTiming.IProps, "marks" | "rests" | "start" | "end">): {
  readonly anchors: readonly IKeyedAnchor[];
  readonly told: readonly ReturnType<typeof stagedFinding>[];
} {
  const told: ReturnType<typeof stagedFinding>[] = [];
  const pauseAt = (place: number): number | null => {
    const here: readonly AutoMovieKinematicsPathTiming.IRest[] = rests.filter(
      ({ at }): boolean => Math.abs(at - place) <= PLACE_ROUNDING,
    );
    return here.length === 0
      ? null
      : here.reduce((sum: number, { seconds }): number => sum + seconds, 0);
  };
  const anchors: IKeyedAnchor[] = [
    { at: 0, second: 0, rate: start, wait: pauseAt(0) ?? 0 },
  ];
  for (const { at: stated, second, rate } of marks) {
    // The begin itself may be among the marks.
    if (Math.abs(stated) <= PLACE_ROUNDING && second === 0) {
      if (
        rate !== null &&
        Math.abs(rate - start) > DURATION_CLOSENESS * Math.max(rate, start)
      )
        told.push(...refusePath({
          kind: "conflict",
          value: rate,
          expected: "The starting speed, or no speed at this mark",
          reason: "The first mark and the start state two speeds. The starting speed is played.",
          fix: "Keep one starting speed.",
        }).errors);
      continue;
    }
    const at: number = Math.abs(stated - 1) <= PLACE_ROUNDING ? 1 : stated;
    const last: IKeyedAnchor = anchors[anchors.length - 1];
    if (at < last.at || at > 1 || second <= last.second) {
      told.push(...refusePath({
        kind: "conflict",
        value: at,
        expected: "Marks in the order of the way, each at a later second than the one before",
        reason: `The mark at parameter ${Number(at.toPrecision(6))} and ${Number(second.toPrecision(6))} s comes after the one at ${Number(last.at.toPrecision(6))} and ${Number(last.second.toPrecision(6))} s, so the way is played without it.`,
        fix: "State the marks in the order in which the way passes them.",
      }).errors);
      continue;
    }
    const pause: number | null = pauseAt(at);
    const own: number | null = pause !== null ? 0 : at >= 1 ? end : null;
    if (
      own !== null &&
      rate !== null &&
      Math.abs(rate - own) > DURATION_CLOSENESS * Math.max(rate, own)
    )
      told.push(...refusePath({
        kind: "conflict",
        value: rate,
        expected: `A change of the parameter of ${Number(own.toPrecision(6))} per second at this mark, or none stated`,
        reason: pause !== null
          ? `The way rests at parameter ${Number(at.toPrecision(6))}, and a speed is stated there. The rest is played.`
          : "The mark at the end and the end itself state two speeds. That of the end is played.",
        fix: "Leave out one of them.",
      }).errors);
    const waits: number = keyedPart(last, at, rests).waits;
    if (second - last.second <= waits)
      told.push(...refusePath({
        kind: "missed",
        value: second,
        expected: `More than ${Number((last.second + waits).toPrecision(6))} s`,
        reason: `The mark at parameter ${Number(at.toPrecision(6))} is reached ${Number((second - last.second).toPrecision(6))} s after the one before, and the pauses between them take ${Number(waits.toPrecision(6))} s. They are played shorter.`,
        fix: "State a later second or shorter pauses.",
      }).errors);
    anchors.push({ at, second, rate: own ?? rate, wait: pause ?? 0 });
  }
  return { anchors, told };
}
