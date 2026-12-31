import type { isTouchPair } from "./isTouchPair";

type Part = Parameters<typeof isTouchPair>[1];

/** Read occurrences in their original order for either ordering of two links. */
export function prepareTouchPairs<T extends { readonly a: Part; readonly b: Part }>(
  items: readonly T[],
): (a: Part, b: Part) => readonly T[] {
  if (items.length === 0) return () => [];
  let pairs: Map<string, T[]> | undefined;
  return (a, b) => {
    if (!pairs) {
      pairs = new Map();
      for (const item of items) {
        const key = pairKey(item.a, item.b);
        const list = pairs.get(key);
        if (list) list.push(item);
        else pairs.set(key, [item]);
      }
    }
    return pairs.get(pairKey(a, b)) ?? [];
  };
}

function pairKey(a: Part, b: Part): string {
  return a.body < b.body || (a.body === b.body && a.link <= b.link)
    ? `${a.body}/${a.link}/${b.body}/${b.link}`
    : `${b.body}/${b.link}/${a.body}/${a.link}`;
}
