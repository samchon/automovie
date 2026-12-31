import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { divideValue } from "../least-work/divideValue";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import type { IDivided } from "./IDivided";

/**
 * Divide a stated value among the joints that share it.
 *
 * Each takes its part of the whole. Where one meets its range, the others take up the rest
 * in proportion. A single coordinate takes the value as it is.
 *
 * @returns `null` with the fault in the report.
 */
export function divideShare(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  rig: IAutoMovieResolvedRig,
  { coordinates: numbers, shares }: IAutoMovieResolvedCoordinateUse,
  value: number,
  rate: number,
): IDivided | null {
  const parts: readonly IAutoMovieResolvedCoordinate[] = Array.from(
    numbers,
    (one: number) => rig.coordinates[one]!,
  );
  const [first] = parts;
  if (parts.length === 1) {
    if (value < first!.least || value > first!.most) {
      refuseRange(first!.least, first!.most);
      return null;
    }
    return { values: [value], rates: [rate] };
  }
  if (
    shares === null &&
    numbers.some((one): boolean => coordinateFreedomOf(rig, one)?.comfort !== undefined)
  ) {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "unsupported",
      segments,
      value,
      expected: "A share with stated parts",
      reason: "The parts of this share follow from their comfort, and no pose is solved where a staging is read.",
      fix: "State each joint by itself.",
    });
    return null;
  }
  const [least, most] = [
    sumOf(({ least: one }): number => one),
    sumOf(({ most: one }): number => one),
  ];
  if (value < least || value > most) {
    refuseRange(least, most);
    return null;
  }
  // Starting and continuing a motion use the same directional rate at a limit.
  const divided = divideValue(
    rig,
    { coordinates: numbers, shares },
    value,
    rate,
  );
  if (typeof divided === "string" || divided.rates === null)
    throw new Error("A stated share and rate must have parts.");
  return { values: divided.values, rates: divided.rates };

  function sumOf(read: (part: IAutoMovieResolvedCoordinate) => number): number {
    return parts.reduce((sum: number, part): number => sum + read(part), 0);
  }

  function refuseRange(minimum: number, maximum: number): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "range",
      segments,
      value,
      expected: `A value from ${minimum} to ${maximum}`,
      reason: `The rig does not admit ${value} here.`,
      fix: "State a value within the range.",
      feasible: {
        kind: "range",
        minimum: minimum === -Infinity ? null : minimum,
        maximum: maximum === Infinity ? null : maximum,
        unit: first!.unit,
      },
    });
  }
}
