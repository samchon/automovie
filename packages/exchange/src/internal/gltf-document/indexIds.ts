/**
 * Map each item to its decimal list index.
 */
export function indexIds<T>(items: T[]): Map<T, string> {
  const map: Map<T, string> = new Map<T, string>();
  items.forEach((item: T, i: number): void => {
    map.set(item, `${i}`);
  });
  return map;
}
