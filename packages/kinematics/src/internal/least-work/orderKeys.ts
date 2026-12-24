import type { IBaseKey } from "./IBaseKey";

/**
 * Bring keys in order of time, each second once. Two different values at one second give
 * that second.
 */
export function orderKeys(keys: readonly IBaseKey[]): readonly IBaseKey[] | number {
  const ordered: IBaseKey[] = [];
  for (const key of [...keys].sort((a: IBaseKey, b: IBaseKey): number => a.second - b.second)) {
    const before: IBaseKey | undefined = ordered.at(-1);
    if (before?.second !== key.second) ordered.push(key);
    else if (key.value.some((value: number, c: number): boolean => value !== before.value[c])) return key.second;
  }
  return ordered;
}
