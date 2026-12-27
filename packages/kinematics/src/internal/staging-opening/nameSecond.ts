import type { ITimed } from "../leg-solving/ITimed";
import { prepareMomentKey } from "./prepareMomentKey";

/**
 * Name a second by the moments of its staging, so that answers about it are found again when
 * another tempo has moved it.
 *
 * It has the name of the first moment that comes then. Between two moments it is named by both and
 * by its share of the time between them, to six digits. Two seconds with one name share a record
 * and no answer, because an answer is used again only for an equal question.
 */
export function nameSecond(
  { staging, schedule: { seconds }, replay }: Pick<ITimed, "staging" | "schedule" | "replay">,
  second: number,
): string {
  const { moments, durations } = staging;
  const clock = replay?.clock;
  if (
    clock?.moments === moments &&
    clock.durations === durations &&
    clock.seconds === seconds
  )
    return clock.name(second);
  const keyOf = prepareMomentKey(staging);
  if (!replay) {
    let before = -1;
    let after = -1;
    for (let index = 0; index < moments.length; ++index) {
      const at = seconds[index]!;
      if (at === second) return keyOf(index);
      if (at < second && (before < 0 || at > seconds[before]!)) before = index;
      if (at > second && at < Infinity && (after < 0 ||
        at < seconds[after]!))
        after = index;
    }
    return between(second, before, after);
  }
  const first = new Map<number, number>();
  for (let i: number = 0; i < moments.length; ++i)
    if (!first.has(seconds[i]!)) first.set(seconds[i]!, i);
  const ordered = [...first.keys()].filter((at) => at < Infinity).sort(
    (a, b) => a - b,
  );
  if (replay) replay.clock = { moments, durations, seconds, name };
  return name(second);

  function name(second: number): string {
    const own = first.get(second);
    if (own !== undefined) return keyOf(own);
    let low: number = 0;
    let high: number = ordered.length;
    while (low < high) {
      const mid: number = (low + high) >>> 1;
      if (ordered[mid]! < second) low = mid + 1;
      else high = mid;
    }
    const before: number = low ? first.get(ordered[low - 1]!)! : -1;
    const after: number = low < ordered.length ? first.get(ordered[low]!)! : -1;
    return between(second, before, after);
  }

  function between(second: number, before: number, after: number): string {
    if (before === -1 || after === -1)
      return JSON.stringify([before === -1 ? null : keyOf(before), after === -1 ? null : keyOf(after)]);
    const share: number =
      (second - seconds[before]!) / (seconds[after]! - seconds[before]!);
    return JSON.stringify([
      keyOf(before),
      keyOf(after),
      Number(share.toPrecision(6)),
    ]);
  }
}
