import type { IAutoMovieRigCoordinate } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { refuseName } from "./refuseName";

/**
 * Find the coordinates that a name means: one, or all parts of a share.
 *
 * @returns Their numbers, or `null` with the fault in the report.
 */
export function findRigCoordinates(
  layout: IRigLayout,
  report: IReadingReport,
  segments: ReadingPath,
  { of, axis }: IAutoMovieRigCoordinate,
): readonly number[] | null {
  const { rig, names, coordinates } = layout;
  const found = names.coordinates.get(of);
  if (found === undefined) {
    refuseName(
      report,
      [...segments, "of"],
      of,
      "a joint, share or channel",
      names.coordinates.keys(),
    );
    return null;
  }
  if (found.kind === "share" && axis === undefined) {
    const parts: (readonly number[] | null)[] = rig.shares![found.index]!.parts.map(
      ({ coordinate }, part: number) =>
        names.coordinates.get(coordinate.of)?.kind === "share"
          ? null
          : findRigCoordinates(
              layout,
              { ...report, errors: [], warnings: [] },
              ["shares", found.index, "parts", part],
              coordinate,
            ),
    );
    // A part that is not found is reported at the share itself.
    return parts.every((part): part is readonly number[] => part !== null)
      ? parts.flat()
      : null;
  }
  const own: number[] = coordinates.flatMap(
    (one, number: number): readonly number[] => (one.of === of ? [number] : []),
  );
  const named: number[] = axis === undefined
    ? own
    : own.filter(
        (number: number): boolean => coordinates[number]!.axis === axis,
      );
  if (named.length === 1) return named;
  const axes: string[] = own.flatMap((number: number): readonly string[] => {
    const own: string | null = coordinates[number]!.axis;
    return own === null ? [] : [own];
  });
  if (axis !== undefined)
    refuseName(report, [...segments, "axis"], axis, `an axis of "${of}"`, axes);
  else
    addFinding(report, {
      kind: "reference",
      segments: [...segments, "axis"],
      value: of,
      expected: own.length > 0 ? `The axis of "${of}" that is meant` : "A joint with a coordinate",
      reason: `"${of}" has ${own.length} coordinates.`,
      fix: own.length > 0 ? "State the axis." : "Name a joint that moves.",
      feasible: { kind: "alternatives", values: axes },
    });
  return null;
}
