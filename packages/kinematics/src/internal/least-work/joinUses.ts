import type { IBaseKey } from "./IBaseKey";
import type { IBaseUse } from "./IBaseUse";

/**
 * Read keyed bases that follow each other without a gap as one, so passes of a cycle go on
 * into each other and do not stop between them.
 *
 * Two are one when the later begins at the second and with the value with which the earlier
 * ends, takes over by no ramp, stands in the same frame, and neither states a rate there.
 */
export function joinUses(uses: readonly IBaseUse[]): readonly IBaseUse[] {
  const joined: IBaseUse[] = [];
  for (const use of uses) {
    const before: IBaseUse | undefined = joined.at(-1);
    if (before === undefined || !follows(before, use)) joined.push(use);
    else
      joined[joined.length - 1] = {
        ...before,
        interval: { start: before.interval.start, end: use.interval.end },
        keys: [...before.keys, ...use.keys.slice(1)],
      };
  }
  return joined;
}

function follows(before: IBaseUse, after: IBaseUse): boolean {
  const last: IBaseKey = before.keys.at(-1)!;
  const first: IBaseKey = after.keys[0]!;
  return (
    before.pace.type === "keyed" &&
    after.pace.type === "keyed" &&
    after.ramp === 0 &&
    after.in === before.in &&
    before.interval.end === after.interval.start &&
    last.second === after.interval.start &&
    first.second === after.interval.start &&
    !first.incoming &&
    !last.incoming &&
    last.rate === null &&
    first.rate === null &&
    last.value.every((value: number, c: number): boolean => value === first.value[c])
  );
}
