import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanCustody as Custody,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { ISiteswap } from "./ISiteswap";

/**
 * Schedule a vanilla siteswap.
 *
 * The landing slots and the pending props follow neunato/siteswap.js at
 * 02aacd4564eaf3ab7b2ecbb70f490761cee7061a, src/validate.js, src/graph.js and
 * src/schedulise.js, copyright 2017 Jan Ivica, MIT.
 *
 * A prop that lands for slot `k` can be caught from the last release of that hand,
 * two beats before, or from its own release where that is later. `dwell` is the held
 * share of that time, so a throw of `v` beats flies `v - 2 dwell` of them, and one
 * of a single beat `1 - dwell`. The highest throw rises `height`, `T = sqrt(8 h / g)`,
 * which gives the length of the beat. A 2 stays in its hand.
 *
 * @param count How many props are staged.
 * @param lead The hand that throws first.
 */
export function prepareSiteswap(
  { pattern, height, dwell, throws: wanted, drops }: Custody.IJugglePattern,
  count: number,
  lead: AutoMovieHumanSide,
): IAutoMovieResult<ISiteswap, IAutoMovieCompilerFinding, null> {
  if (!/^[0-9a-z]+$/i.test(pattern)) return motionFailure("motion.juggle", "parameter", pattern,
    "siteswap digits or letters", "The pattern names no throws.", ["pattern"]);
  const written: readonly number[] = [...pattern].map((digit) => parseInt(digit, 36));
  const period: number = written.length;
  const claimed: Map<number, number> = new Map();
  for (const [i, toss] of written.entries()) {
    const landing: number = (i + toss) % period;
    const other: number | undefined = claimed.get(landing);
    if (other !== undefined) return motionFailure("motion.juggle", "conflict", `${other + 1} and ${i + 1}`,
      "digits that all land on beats of their own", "Two throws of the pattern come down on the same beat.", ["pattern"]);
    claimed.set(landing, i);
  }
  const needed: number = written.reduce((sum, toss) => sum + toss, 0) / period;
  if (needed !== count) return motionFailure("motion.juggle", "parameter", count, `${needed} props`,
    "The mean digit is the count of props.", ["props"]);
  const longest: number = Math.max(...written);
  if (longest < 3) return motionFailure("motion.juggle", "parameter", pattern, "a pattern with a digit of 3 or more",
    "No throw is high enough for the height to set the beat.", ["pattern"]);
  if (height <= 0) return motionFailure("motion.juggle", "parameter", height, "a positive height in metres",
    "The highest throw does not rise.", ["height"]);
  if (dwell <= 0 || dwell >= 1) return motionFailure("motion.juggle", "parameter", dwell, "a share between 0 and 1",
    "A hand holds a prop for a part of its cycle.", ["dwell"]);
  if (!Number.isInteger(wanted) || wanted < 1) return motionFailure("motion.juggle", "parameter", wanted,
    "a whole number of throws from 1", "Nothing is thrown.", ["throws"]);
  for (const [i, drop] of (drops ?? []).entries()) if (!Number.isInteger(drop) || drop < 1 || drop > wanted)
    return motionFailure("motion.juggle", "parameter", drop, `a throw from 1 to ${wanted}`,
      "The dropped throw is not made.", ["drops", i]);

  const beats = (toss: number): number => toss - (toss === 1 ? 1 : 2) * dwell;
  const beat: number = Math.sqrt(8 * height / Gravity.STANDARD) / beats(longest);
  // The first beat is a throw, and an odd period starts with the other hand each time.
  const first: number = written.findIndex((toss) => toss !== 0 && toss !== 2);
  const cycle: readonly number[] = [...written.slice(first), ...written.slice(0, first)];
  const incoming: number[] = [];
  for (const [i, toss] of cycle.entries()) incoming[(i + toss) % period] = toss;

  const hand = (slot: number): AutoMovieHumanSide => slot % 2 === 0 ? lead : lead === "left" ? "right" : "left";
  const pending: Map<number, number> = new Map();
  const taken: { side: AutoMovieHumanSide; start: number | null }[] = [];
  for (let slot = 0; slot < longest; ++slot) if (incoming[slot % period]! > slot) {
    pending.set(slot, taken.length);
    taken.push({ side: hand(slot), start: null });
  }
  const throws: ISiteswap["throws"][number][] = [];
  const holds: ISiteswap["holds"][number][] = [];
  let last: number = 0;
  // Each prop is thrown again within a period of its landing, unless its digits are all 2.
  for (let slot = 0; throws.length < wanted && slot - last <= period + longest; ++slot) {
    const prop: number | undefined = pending.get(slot);
    if (prop === undefined) continue;
    pending.delete(slot);
    const toss: number = cycle[slot % period]!;
    if (toss === 2) {
      pending.set(slot + 2, prop);
      continue;
    }
    last = slot;
    const release: number = slot * beat;
    const arrival: number = release + beats(toss) * beat;
    const to: AutoMovieHumanSide = hand(slot + toss);
    const caught: boolean = !drops?.includes(throws.length + 1);
    holds.push({ prop, ...taken[prop]!, end: release });
    throws.push({ prop, from: hand(slot), to, release, arrival, caught });
    if (!caught) continue;
    pending.set(slot + toss, prop);
    taken[prop] = { side: to, start: arrival };
  }
  if (throws.length < wanted) return motionFailure("motion.juggle", "conflict", throws.length, `${wanted} throws`,
    "After the drops no prop is left to throw.", ["drops"]);
  for (const prop of pending.values()) holds.push({ prop, ...taken[prop]!, end: null });
  for (const { prop, side, start } of holds) {
    const other = start === null ? undefined : holds.find((hold) => hold.prop !== prop && hold.side === side &&
      (hold.start ?? -Infinity) <= start && (hold.end ?? Infinity) > start);
    if (other) return motionFailure("motion.juggle", "conflict", start,
      "an empty hand for every catch, which more throws or drops at the end can leave",
      `The ${side} hand still has prop ${other.prop + 1} when prop ${prop + 1} comes down.`, ["drops"]);
  }
  return { success: true, value: { throws, holds } };
}
