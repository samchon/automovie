import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { StagedFinding } from "../staged-answers/StagedFinding";

/**
 * A reference moves warnings to the same body, leaving their original
 * paths in the causes. Compare all fields only where two places tie.
 */
export function distinctFindings(
  findings: readonly StagedFinding[],
): readonly StagedFinding[] {
  const found = new Map<string, StagedFinding | Set<string>>();
  const unique: StagedFinding[] = [];
  for (const finding of findings) {
    const place: string = JSON.stringify([
      finding.producer,
      finding.severity,
      finding.kind,
      finding.segments,
      finding.reason,
    ]);
    const prior = found.get(place);
    if (prior === finding) continue;
    if (prior === undefined) found.set(place, finding);
    else {
      const names = prior instanceof Set
        ? prior
        : new Set([Plain.digestPlainContent(prior)]);
      if (prior !== names) found.set(place, names);
      const name = Plain.digestPlainContent(finding);
      if (names.has(name)) continue;
      names.add(name);
    }
    unique.push(finding);
  }
  return unique;
}
