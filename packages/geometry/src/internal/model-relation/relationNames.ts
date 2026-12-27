import type {
  IAutoMovieModelMirror,
  IAutoMovieModelRelation,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { copyContactName } from "../model-runtime/copyContactName";
import { copyPartName } from "../model-runtime/copyPartName";
import { modelCourse } from "../model-runtime/modelCourse";
import type { IRelationName } from "./IRelationName";

/**
 * Prepare the names that a declared one stands for: itself, or every copy of a
 * repeated part, joint or site.
 *
 * @param exists Whether the model holds a part. The end of an open course can
 *   leave a part out of a copy.
 */
export function relationNames(
  repeats: readonly IAutoMovieModelRepeat[], exists: (part: string) => boolean,
  mirrors: readonly IAutoMovieModelMirror[] = [],
): (thing: IAutoMovieModelRelation.Thing) => readonly IRelationName[] {
  const rows = repeats.map((spec) => ({ spec, course: modelCourse(spec) }));
  const parts = new Map<string, typeof rows[number]>();
  const sites = new Map<string, typeof rows[number]>();
  for (const row of rows) {
    for (const id of row.spec.parts ??
      [])
      if (!parts.has(id)) parts.set(id, row);
    for (const { id } of [...row.spec.joints ?? [], ...row.spec.sites ?? []])
      if (!sites.has(id)) sites.set(id, row);
  }
  for (const mirror of mirrors)
    for (const [from, to] of Object.entries(mirror.pairs)) {
      if (parts.has(from) && !parts.has(to)) parts.set(to, parts.get(from)!);
      if (sites.has(from) && !sites.has(to)) sites.set(to, sites.get(from)!);
    }
  return (thing: IAutoMovieModelRelation.Thing): readonly IRelationName[] => {
    const part: string | null = typeof thing === "string"
      ? thing
      : "part" in thing
        ? thing.part
        : null;
    const row = typeof thing === "object" && "site" in thing
      ? sites.get(thing.site)
      : parts.get(part!);
    if (!row) return [{ thing, repeat: null, copy: 0 }];
    const names: IRelationName[] = [];
    for (let copy: number = 0; copy < row.course.count; ++copy) {
      if (typeof thing === "object" && "site" in thing) {
        names.push({
          thing: {
            site: copyContactName(row.spec, row.course, thing.site, copy),
          },
          repeat: row.spec,
          copy,
        });
        continue;
      }
      const name: string = copyPartName(row.spec, row.course, part!, copy);
      if (exists(name))
        names.push({ thing: typeof thing === "string" ? name : { ...thing, part: name }, repeat: row.spec, copy });
    }
    return names;
  };
}
