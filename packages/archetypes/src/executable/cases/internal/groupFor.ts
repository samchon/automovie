/** The ordered entries for a catalog key, created on its first occurrence. */
export function groupFor<T>(groups: Map<string, T[]>, key: string): T[] {
  let group = groups.get(key);
  if (group === undefined) {
    group = [];
    groups.set(key, group);
  }
  return group;
}
