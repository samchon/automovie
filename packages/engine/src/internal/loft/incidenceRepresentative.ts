/** Find an incidence component's canonical key, compressing its path. */
export function incidenceRepresentative(
  map: Map<string, string>,
  key: string,
): string {
  let root: string = key;
  while (map.has(root) && map.get(root) !== root) root = map.get(root)!;
  let cursor: string = key;
  while (map.has(cursor) && map.get(cursor) !== cursor) {
    const next: string = map.get(cursor)!;
    map.set(cursor, root);
    cursor = next;
  }
  return root;
}
