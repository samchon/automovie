import { AutoMovieGeometryDependency as Dependency } from "@automovie/geometry";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";

/**
 * Refuse coordinates that depend on each other in a ring.
 *
 * @param needs For each coordinate the one that it follows, -1 for none.
 * @param placeOf Path of the field that names it.
 * @param what What each takes from the next, for the text.
 */
export function checkCoordinateRings(
  { coordinates }: IRigLayout,
  report: IReadingReport,
  needs: readonly number[],
  placeOf: (coordinate: number) => ReadingPath,
  what: string,
): void {
  const rings: readonly number[] = Dependency.couple(needs.map((need: number): readonly number[] => (need < 0 ? [] : [need])));
  for (const [least, label] of rings.entries()) {
    if (label !== least || (needs[least] !== least && rings.indexOf(least, least + 1) < 0)) continue;
    const ring: number[] = [least];
    for (let next: number = needs[least]!; next !== least; next = needs[next]!) ring.push(next);
    const named: string = ring.map((one: number): string => [coordinates[one]!.of, coordinates[one]!.axis ?? []].flat().join(".")).join(", ");
    addFinding(report, {
      kind: "cycle",
      segments: placeOf(least),
      value: coordinates[least]!.of,
      expected: "A coordinate that does not come back to itself",
      reason: `${named} take ${what} from each other in a ring.`,
      fix: "Let one of them stand by itself.",
    });
  }
}
