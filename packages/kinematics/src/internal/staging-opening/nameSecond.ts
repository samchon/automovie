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
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  second: number,
): string {
  let before: number = -1;
  let after: number = -1;
  let own: number = -1;
  for (let moment: number = 0; own === -1 && moment < staging.moments.length; ++moment) {
    const at: number = seconds[moment]!;
    if (at === second) own = moment;
    else if (at < second && (before === -1 || at > seconds[before]!))
      before = moment;
    else if (at > second && at < Infinity && (after === -1 || at < seconds[after]!)) after = moment;
  }
  const keyOf: ReturnType<typeof prepareMomentKey> = prepareMomentKey(staging);
  if (own !== -1) return keyOf(own);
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
