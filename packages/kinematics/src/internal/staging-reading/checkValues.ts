import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedCoordinateUse,
} from "@automovie/interface";

import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { PlainStatement } from "./PlainStatement";

/** Test that a key names each coordinate once, and warn of a value that the rig does not admit. */
export function checkValues(
  reading: IReading,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  { keys }: Extract<PlainStatement, { readonly type: "base" | "keys" }>,
  { coordinates }: INamedParts,
): void {
  let use: number = 0;
  keys.forEach(({ values }, key: number): void => {
    const seen: Set<number> = new Set<number>();
    values.forEach(({ of, value }, index: number): void => {
      const { body, coordinates: own }: IAutoMovieResolvedCoordinateUse = coordinates[use++]!;
      const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "keys", key, "values", index];
      if (own.some((one: number): boolean => seen.has(one)))
        AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
          kind: "duplicate", segments: place, value: of, expected: "Each coordinate once in a key", reason: `This key already states "${of}".`, fix: "Remove one of both.",
        });
      own.forEach((one: number): void => void seen.add(one));
      const parts: readonly IAutoMovieResolvedCoordinate[] = Array.from(own, (
        one: number,
      ) => reading.rigs[body]!.coordinates[one]!);
      const least: number = parts.reduce((sum: number, part): number => sum + part.least, 0);
      const most: number = parts.reduce((sum: number, part): number => sum + part.most, 0);
      if (value < least || value > most)
        AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
          warning: true, kind: "range", segments: [...place, "value"], value, expected: `A value from ${least} to ${most}`,
          reason: `"${of}" cannot reach ${value}.`, fix: "State a value that the rig admits. The nearest one is played otherwise.",
        });
    });
  });
}
