import type { IPlaceRelation } from "./IPlaceRelation";
import { findPlacement } from "./findPlacement";
import { placePath } from "./placePath";
import { toLocalPoint } from "./toLocalPoint";

/** In which order the members of a row stand along the `+X` of the first. */
export function relateOrder(paths: readonly (readonly string[])[]): IPlaceRelation {
  return {
    name: `order of ${paths.map(placePath).join(", ")}`,
    read: (place) => {
      const row = paths.map((path) => findPlacement(place, path));
      const first = row[0];
      if (!first || row.some((one) => !one)) return null;
      const along: number[] = row.map((one) => toLocalPoint(first.frame, one!.frame.position).x);
      return along
        .map((_, i) => i)
        .sort((a, b) => along[a]! - along[b]!)
        .map((value) => ({ value, power: 0 }));
    },
  };
}
