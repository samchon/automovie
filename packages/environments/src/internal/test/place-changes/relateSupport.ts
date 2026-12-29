import type { IPlaceRelation } from "./IPlaceRelation";
import { findPlacement } from "./findPlacement";
import { placePath } from "./placePath";

/**
 * Whether a thing rests, and rests on what the path names: a placed thing, or an entry or
 * room whose floor bears it.
 */
export function relateSupport(
  path: readonly string[],
  bearer: readonly string[],
): IPlaceRelation {
  return {
    name: `support of ${placePath(path)} by ${placePath(bearer)}`,
    read: (place) => {
      const { compiler, environment } = place;
      const thing = findPlacement(place, path);
      const report = environment && compiler.environment.supportReport(environment).value;
      const row = report?.find(({ node }) => node === thing?.id);
      if (!environment || !row) return null;
      const id: string = placePath([environment.id, ...bearer]);
      const borne: boolean = row.support === id || !!row.support?.startsWith(`${id}/`);
      return [row.status === "resting", borne].map((value) => ({
        value: Number(value),
        power: 0,
      }));
    },
  };
}
