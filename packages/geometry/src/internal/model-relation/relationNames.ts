import type {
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
): (thing: IAutoMovieModelRelation.Thing) => readonly IRelationName[] {
  const rows = repeats.map((spec) => ({ spec, course: modelCourse(spec) }));
  return (thing: IAutoMovieModelRelation.Thing): readonly IRelationName[] => {
    const part: string | null = typeof thing === "string"
      ? thing
      : "part" in thing
        ? thing.part
        : null;
    const row = rows.find(({ spec }) =>
      typeof thing === "object" && "site" in thing
        ? [...(spec.joints ?? []), ...(spec.sites ?? [])].some(
            (node) => node.id === thing.site,
          )
        : spec.parts?.includes(part!),
    );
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
