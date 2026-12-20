import type { ISelector } from "./ISelector";

export function selectChild(value: unknown, key: string | number | ISelector): PropertyKey | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof key !== "object") return Object.hasOwn(value, key) ? key : undefined;
  let index: number | undefined;
  for (const [i, item] of (value as readonly ISelector[]).entries())
    if (item.id === key.id) {
      if (index !== undefined) return -1;
      index = i;
    }
  return index;
}
