import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

/**
 * Put findings in the order of the declaration and tell each once: all passes of a cycle read
 * the same text, so they find the same faults.
 *
 * An entry of a list goes by its number and a field by its place in the declaration. A field
 * that the declaration lacks comes after those that it has, in the order in which they were met.
 *
 * @param declared The text in which the findings lie.
 * @param first Fields of the declaration itself that come before its others.
 */
export function orderFindings(
  findings: readonly AutoMovieGeometryRigReadingOperations.IReadingFinding[],
  declared: object,
  first: readonly string[],
): AutoMovieGeometryRigReadingOperations.IReadingFinding[] {
  const seen: Set<string> = new Set<string>();
  const met: Map<string | number, number> = new Map<string | number, number>();
  const orders: Map<object, { readonly map: Map<string, number>; readonly count: number }> = new Map();
  let rootOrder: { readonly map: Map<string, number>; readonly count: number } | undefined;
  const ranked: { readonly finding: AutoMovieGeometryRigReadingOperations.IReadingFinding; readonly ranks: readonly number[] }[] = [];
  for (let i: number = 0; i < findings.length; ++i) {
    const finding: AutoMovieGeometryRigReadingOperations.IReadingFinding = findings[i]!;
    const { kind, segments, reason } = finding;
    const key: string = findingKey(kind, segments, reason);
    if (seen.has(key)) continue;
    seen.add(key);
    for (let j: number = 0; j < segments.length; ++j) {
      const segment: string | number = segments[j]!;
      if (met.has(segment) === false) met.set(segment, met.size);
    }
    ranked.push({ finding, ranks: ranksOf(segments) });
  }
  return ranked.sort(({ ranks: a }, { ranks: b }): number => {
    const limit: number = Math.min(a.length, b.length);
    for (let index: number = 0; index < limit; ++index)
      if ((a[index]!) !== (b[index]!))
        return a[index]! - b[index]!;
    return a.length - b.length;
  }).map(({ finding }): AutoMovieGeometryRigReadingOperations.IReadingFinding => finding);

  function orderOf(
    holder: object,
    depth: number,
  ): { readonly map: Map<string, number>; readonly count: number } {
    if (depth === 0) {
      if (rootOrder !== undefined) return rootOrder;
      const keys: readonly string[] = Object.keys(holder);
      const map: Map<string, number> = new Map<string, number>();
      for (let i: number = 0; i < first.length; ++i) {
        const name: string = first[i]!;
        if (map.has(name) === false) map.set(name, i);
      }
      for (let i: number = 0; i < keys.length; ++i) {
        const name: string = keys[i]!;
        if (map.has(name) === false) map.set(name, first.length + i);
      }
      rootOrder = { map, count: first.length + keys.length };
      return rootOrder;
    }
    let cached = orders.get(holder);
    if (cached === undefined) {
      const keys: readonly string[] = Object.keys(holder);
      const map: Map<string, number> = new Map<string, number>();
      for (let i: number = 0; i < keys.length; ++i)
        map.set(keys[i]!, i);
      cached = { map, count: keys.length };
      orders.set(holder, cached);
    }
    return cached;
  }

  function ranksOf(segments: AutoMovieGeometryRigReadingOperations.ReadingPath): readonly number[] {
    let holder: unknown = declared;
    const ranks: number[] = new Array<number>(segments.length);
    for (let depth: number = 0; depth < segments.length; ++depth) {
      const segment: string | number = segments[depth]!;
      const current: object | null = typeof holder === "object" && holder !== null
        ? holder
        : null;
      holder = current === null
        ? undefined
        : (current as Readonly<Record<string, unknown>>)[segment];
      if (typeof segment === "number") {
        ranks[depth] = segment;
        continue;
      }
      if (current === null) {
        if (depth === 0) {
          const place: number = first.indexOf(segment);
          ranks[depth] = place < 0 ? first.length + met.get(segment)! : place;
        } else {
          ranks[depth] = met.get(segment)!;
        }
        continue;
      }
      const { map, count } = orderOf(current, depth);
      const place: number | undefined = map.get(segment);
      ranks[depth] = place === undefined ? count + met.get(segment)! : place;
    }
    return ranks;
  }
}

/** Collision-free key for a finding without JSON serialization. */
function findingKey(
  kind: string,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  reason: string,
): string {
  let key: string = `${kind.length}:${kind}|${segments.length}:`;
  for (let i: number = 0; i < segments.length; ++i) {
    const segment: string | number = segments[i]!;
    key += typeof segment === "number"
      ? `#${segment}/`
      : `s${segment.length}:${segment}/`;
  }
  return `${key}|${reason.length}:${reason}`;
}
