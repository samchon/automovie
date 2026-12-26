import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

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
  report: Reading.IReadingReport,
  segments: Reading.ReadingPath,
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
    Reading.addFinding(report, {
      kind: "unsupported",
      segments,
      value,
      expected: "A share with stated parts",
      reason: "The parts of this share follow from their comfort, and no pose is solved where a staging is read.",
      fix: "State each joint by itself.",
    });
    return null;
  }
  const weights: readonly number[] = parts.map(
    (_, part: number): number => shares?.[part] ?? 1 / parts.length,
  );
  const values: number[] = parts.map((): number => 0);
  const open: Set<number> = new Set(parts.keys());
  let left: number = value;
  while (open.size > 0) {
    const whole: number = Array.from(open).reduce(
      (sum: number, part: number): number => sum + weights[part]!,
      0,
    );
    const beyond: readonly number[] = Array.from(open).filter(
      (part: number): boolean => {
        const share: number = (left * weights[part]!) / whole;
        return share < parts[part]!.least || share > parts[part]!.most;
      },
    );
    const settled: readonly number[] = beyond.length > 0
      ? beyond
      : Array.from(open);
    let taken: number = 0;
    for (const part of settled) {
      const share: number = (left * weights[part]!) / whole;
      values[part] =
        Math.min(parts[part]!.most, Math.max(parts[part]!.least, share));
      taken += values[part]!;
      open.delete(part);
    }
    left -= taken;
  }
  const [least, most] = [
    sumOf(({ least: one }): number => one),
    sumOf(({ most: one }): number => one),
  ];
  if (value < least || value > most) {
    refuseRange(least, most);
    return null;
  }
  return {
    values,
    rates: weights.map((weight: number): number => weight * rate),
  };

  function sumOf(read: (part: IAutoMovieResolvedCoordinate) => number): number {
    return parts.reduce((sum: number, part): number => sum + read(part), 0);
  }

  function refuseRange(minimum: number, maximum: number): void {
    Reading.addFinding(report, {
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
