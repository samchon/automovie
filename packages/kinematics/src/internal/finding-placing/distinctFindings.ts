import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { StagedFinding } from "../staged-answers/StagedFinding";

/**
 * A reference moves warnings to the same body, leaving their original
 * paths in the causes. Compare all fields only where two places tie.
 */
export function distinctFindings(
  findings: readonly StagedFinding[],
): readonly StagedFinding[] {
  if (findings.length <= 1) return findings;
  const found = new Map<string, StagedFinding | Set<string>>();
  const unique: StagedFinding[] = [];
  for (const finding of findings) {
    const place: string = placeKey(finding);
    const prior = found.get(place);
    if (prior === finding) continue;
    if (prior === undefined) found.set(place, finding);
    else {
      const names = prior instanceof Set
        ? prior
        : new Set([AutoMovieGeometryPlainContentOperations.digestPlainContent(prior)]);
      if (prior !== names) found.set(place, names);
      const name = AutoMovieGeometryPlainContentOperations.digestPlainContent(finding);
      if (names.has(name)) continue;
      names.add(name);
    }
    unique.push(finding);
  }
  return unique;
}

/** Injective key for the identity fields that group findings before full digest comparison. */
function placeKey({
  producer,
  severity,
  kind,
  segments,
  reason,
}: StagedFinding): string {
  let key: string = `${producer.length}:${producer}${severity.length}:${severity}${kind.length}:${kind}${segments.length}:`;
  for (let i: number = 0; i < segments.length; ++i) {
    const seg: string | number = segments[i]!;
    if (typeof seg === "number") key += `n${seg},`;
    else key += `s${seg.length}:${seg}`;
  }
  return `${key}${reason.length}:${reason}`;
}
