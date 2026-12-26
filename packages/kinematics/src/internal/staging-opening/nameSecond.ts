import type { ITimed } from "../leg-solving/ITimed";
import { momentKeys } from "./momentKeys";

/**
 * Name a second by the moments of its staging, so that answers about it are found again when
 * another tempo has moved it.
 *
 * It has the name of the first moment that comes then. Between two moments it is named by both and
 * by its share of the time between them, to six digits. Two seconds with one name share a record
 * and no answer, because an answer is used again only for an equal question.
 *
 * Callers naming many seconds of one immutable `(staging, schedule)` can use `prepareSecondNamer`
 * to construct `momentKeys` and sort/index times once.
 *
 * @param keys Optional precomputed `momentKeys(staging)` array.
 */
export function nameSecond(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  second: number,
  keys: readonly string[] = momentKeys(staging),
): string {
  let before: number = -1;
  let after: number = -1;
  for (let moment: number = 0; moment < keys.length; ++moment) {
    const at: number = seconds[moment]!;
    if (at === second) return keys[moment]!;
    if (at < second && (before === -1 || at > seconds[before]!))
      before = moment;
    if (at > second && at < Infinity && (after === -1 || at < seconds[after]!)) after = moment;
  }
  if (before === -1 || after === -1)
    return JSON.stringify([keys[before] ?? null, keys[after] ?? null]);
  const share: number =
    (second - seconds[before]!) / (seconds[after]! - seconds[before]!);
  return JSON.stringify([
    keys[before],
    keys[after],
    Number(share.toPrecision(6)),
  ]);
}
