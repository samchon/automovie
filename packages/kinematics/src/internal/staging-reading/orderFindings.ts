import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";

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
  findings: readonly Reading.IReadingFinding[],
  declared: object,
  first: readonly string[],
): Reading.IReadingFinding[] {
  const seen: Set<string> = new Set<string>();
  const met: Map<string | number, number> = new Map<string | number, number>();
  const ranked: readonly { readonly finding: Reading.IReadingFinding; readonly ranks: readonly number[] }[] = findings.flatMap(
    (finding) => {
      const { kind, segments, reason } = finding;
      const key: string = JSON.stringify([kind, segments, reason]);
      if (seen.has(key)) return [];
      seen.add(key);
      for (const segment of segments)
        if (met.has(segment) === false) met.set(segment, met.size);
      return [{ finding, ranks: ranksOf(segments) }];
    },
  );
  return Array.from(ranked).sort(({ ranks: a }, { ranks: b }): number => {
    for (let index: number = 0; index < Math.min(a.length, b.length); ++index)
      if (
      a[index] !== b[index]
    )
      return a[index]! - b[index]!;
    return a.length - b.length;
  }).map(({ finding }): Reading.IReadingFinding => finding);

  function ranksOf(segments: Reading.ReadingPath): readonly number[] {
    let holder: unknown = declared;
    return segments.map((segment: string | number, depth: number): number => {
      const fields: Readonly<Record<string, unknown>> = typeof holder === "object" && holder !== null
        ? holder as Readonly<Record<string, unknown>>
        : {};
      holder = fields[segment];
      if (typeof segment === "number") return segment;
      const names: readonly string[] = depth === 0
        ? [...first, ...Object.keys(fields)]
        : Object.keys(fields);
      const place: number = names.indexOf(segment);
      return place < 0 ? names.length + met.get(segment)! : place;
    });
  }
}
