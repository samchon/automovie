import type { IObjectRows } from "./IObjectRows";
import type { IShotObjects } from "./IShotObjects";

/**
 * Project the union of the consumers' keys once, so a shared time reads each
 * animated channel a single time.
 */
export function prepareObjectRows(
  objects: IShotObjects,
  consumers: readonly (readonly string[])[],
): IObjectRows {
  const places: number[] = [];
  const slots: number[][] = consumers.map((keys) =>
    keys.map((key: string): number => {
      const place: number = objects.keys.indexOf(key);
      if (place < 0) return -1;
      const slot: number = places.indexOf(place);
      return slot < 0 ? places.push(place) - 1 : slot;
    }),
  );
  return { read: objects.project(places), slots };
}
