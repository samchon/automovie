import type { IBaseKey } from "./IBaseKey";

/**
 * Bring keys in order of time, each second once. The first one that is stated for a second
 * counts.
 *
 * @param twice Is given each second at which another value is stated too.
 */
export function orderKeys(
  keys: readonly IBaseKey[],
  twice: (second: number) => void,
): readonly IBaseKey[] {
  const ordered: IBaseKey[] = [];
  for (
    const key of
    [...keys].sort((a: IBaseKey, b: IBaseKey): number => a.second - b.second)
  ) {
    const before: IBaseKey | undefined = ordered.at(-1);
    if (before?.second !== key.second) ordered.push(key);
    else if (
      key.value.some((value: number, c: number): boolean => value !== before.value[c])
    )
      twice(key.second);
  }
  return ordered;
}
