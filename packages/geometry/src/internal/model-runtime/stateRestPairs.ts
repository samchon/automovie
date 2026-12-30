import type { IAutoMovieRig } from "@automovie/interface";

import type { ModelIssues } from "./ModelIssues";

/** Resolve both site names independently before a parent renames them. */
export function stateRestPairs(
  pairs: readonly IAutoMovieRig.IRestPair[],
  site: (id: string) => string | null,
  absent: (id: string) => boolean,
  issues: ModelIssues,
  producer: string,
  path: readonly (string | number)[],
): readonly IAutoMovieRig.IRestPair[] {
  const rows: IAutoMovieRig.IRestPair[] = [];
  const known: Map<string, Set<string>> = new Map();
  for (const [index, pair] of pairs.entries()) {
    const from: string | null = site(pair.from);
    const to: string | null = site(pair.to);
    // An omitted join or control can share a name with a surviving site.
    if (from === null && !absent(pair.from))
      issues.tell(
        producer, "reference", [...path, index, "from"], "Unknown contact site.", pair.from,
      );
    if (to === null && !absent(pair.to))
      issues.tell(
        producer, "reference", [...path, index, "to"], "Unknown contact site.", pair.to,
      );
    if (from === null || to === null) continue;
    if (from === to) {
      issues.tell(producer, "range", [...path, index, "to"],
        "A rest pair needs two distinct contact sites.", pair.to);
      continue;
    }
    if (known.get(from)?.has(to) || known.get(to)?.has(from)) {
      issues.tell(producer, "duplicate", [...path, index],
        "This pair of contact sites is already stated.", pair.to);
      continue;
    }
    if (!known.has(from)) known.set(from, new Set());
    known.get(from)!.add(to);
    rows.push({ from, to });
  }
  return rows;
}
