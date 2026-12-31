import { AutoMovieGeometryDependency } from "../../composition/AutoMovieGeometryDependency";
import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";

/**
 * Refuse coordinates that depend on each other in a ring.
 *
 * @param needs For each coordinate those that it follows.
 * @param placeOf Path of the field that names it.
 * @param what What each takes from the next, for the text.
 */
export function checkCoordinateRings(
  { coordinates }: IRigLayout,
  report: IReadingReport,
  needs: readonly (readonly number[])[],
  placeOf: (coordinate: number) => ReadingPath,
  what: string,
): void {
  const rings: readonly number[] = AutoMovieGeometryDependency.couple(needs);
  /** The rings of more than one coordinate, by their least one. */
  const joined: ReadonlySet<number> = new Set(
    rings.filter((label, one) => label !== one),
  );
  for (const [least, label] of rings.entries()) {
    if (
      label !== least ||
      (!needs[least]!.includes(least) &&
      !joined.has(least))
    )
      continue;
    const ring: readonly number[] = [...rings.keys()].filter(
      (one: number): boolean => rings[one] === least,
    );
    const named: string = ring.map((one: number): string => [coordinates[one]!.of, coordinates[one]!.axis ?? []].flat().join(".")).join(
      ", ",
    );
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
