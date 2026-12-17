import { wholeModelName } from "./wholeModelName";

/** What the names of a repeated part's first and last copies end in. */
export interface IModelCopyEnds {
  /** The copy at the start of the course. */
  readonly first: string;

  /** The copy at its end. */
  readonly last: string;

  /** Every copy, in the order of the course. */
  readonly all: readonly string[];
}

/**
 * Name the first and last copies that the anchors of a finished declaration ask
 * for, and every copy of a repeated part that a site's `cover.clear` names by
 * its declared id, anywhere but inside an `assembly`.
 *
 * What has no such anchor is returned as it is, and an anchor on a part that is
 * not repeated keeps its `copy`, which no anchor may still state.
 *
 * @param ends The copies of each repeated part, by its declared id.
 */
export function nameModelCopies<T>(
  value: T,
  ends: ReadonlyMap<string, IModelCopyEnds>,
): T {
  return ends.size === 0 ? value : (walk(value) as T);

  function walk(entry: unknown): unknown {
    if (typeof entry !== "object" || entry === null) return entry;
    if (Array.isArray(entry)) {
      const list: unknown[] = entry.map(walk);
      return list.some((one, i): boolean => one !== entry[i]) ? list : entry;
    }
    const source: Readonly<Record<string, unknown>> = entry as Readonly<
      Record<string, unknown>
    >;
    if (source.type === "assembly") return source;
    let changed: boolean = false;
    const result: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(source)) {
      result[key] =
        key === "cover" && isCover(field)
          ? { ...field, clear: every(field.clear) }
          : walk(field);
      changed ||= result[key] !== field;
    }
    const { part, copy } = source;
    if (typeof part === "string" && (copy === "first" || copy === "last")) {
      const whole: string | null = wholeModelName(ends, part);
      if (whole !== null) {
        result.part = `${whole}${ends.get(whole)![copy]}${part.slice(whole.length)}`;
        delete result.copy;
        return result;
      }
    }
    return changed ? result : source;
  }

  /** The names, with a repeated part's declared id in place of all its copies. */
  function every(names: readonly string[]): readonly string[] {
    return names.some((name: string): boolean => ends.has(name))
      ? names.flatMap((name: string): readonly string[] => {
          const copies: IModelCopyEnds | undefined = ends.get(name);
          return copies === undefined
            ? [name]
            : copies.all.map((suffix: string): string => `${name}${suffix}`);
        })
      : names;
  }
}

/** Whether a field is a site's `cover`, a list of parts to keep clear of. */
function isCover(field: unknown): field is { clear: readonly string[] } {
  return (
    typeof field === "object" &&
    field !== null &&
    Array.isArray((field as { clear?: unknown }).clear)
  );
}
