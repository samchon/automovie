import { wholeModelName } from "./wholeModelName";

/** The numbers of a repeated part's first and last copies. */
export interface IModelCopyEnds {
  /** Number of the copy at the start of the course. */
  readonly first: number;

  /** Number of the copy at its end. */
  readonly last: number;
}

/**
 * Name the first and last copies that the anchors of a finished declaration ask
 * for, anywhere but inside an `assembly`.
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
      result[key] = walk(field);
      changed ||= result[key] !== field;
    }
    const { part, copy } = source;
    if (typeof part === "string" && (copy === "first" || copy === "last")) {
      const whole: string | null = wholeModelName(ends, part);
      if (whole !== null) {
        result.part = `${whole}-${ends.get(whole)![copy]}${part.slice(whole.length)}`;
        delete result.copy;
        return result;
      }
    }
    return changed ? result : source;
  }
}
