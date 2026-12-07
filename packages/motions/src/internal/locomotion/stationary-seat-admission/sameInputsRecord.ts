import { sameInputsOptional as optional } from "./sameInputsOptional";

export function sameInputsRecord<Key extends string, T>(
  p: Partial<Record<Key, T>>,
  q: Partial<Record<Key, T>>,
  equal: (p: T, q: T) => boolean,
): boolean {
  const keys: Set<Key> = new Set<Key>([
    ...(Object.keys(p) as Key[]),
    ...(Object.keys(q) as Key[]),
  ]);
  for (const key of keys) if (!optional(p[key], q[key], equal)) return false;
  return true;
}
