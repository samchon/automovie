import type { ISelector } from "./ISelector";

export function selectChild(value: unknown, key: string | number | ISelector): PropertyKey | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof key !== "object") return Object.hasOwn(value, key) ? key : undefined;
  const index: number = (value as readonly ISelector[]).findIndex((item: ISelector): boolean => item.id === key.id);
  return index < 0 ? undefined : index;
}
