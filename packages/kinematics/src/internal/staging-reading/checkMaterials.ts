import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import type { IReading } from "./IReading";

/** Tell of two rigs that state different numbers for one pair of materials. Each keeps its own. */
export function checkMaterials({ rigs, report }: IReading): void {
  const known: Map<string, readonly [value: number, place: AutoMovieGeometryRigReadingOperations.ReadingPath]> = new Map();
  rigs.forEach((resolved, body: number): void => resolved?.rig.materials?.forEach((
    { id, pairs },
    material: number,
  ): void => pairs?.forEach((
    pair,
    row: number,
  ): void => {
    for (const field of ["friction", "restitution"] as const) {
      const value: number | undefined = pair[field];
      if (value === undefined) continue;
      const firstId: string = id <= pair.with ? id : pair.with;
      const secondId: string = id <= pair.with ? pair.with : id;
      const key: string = `${field}:${firstId.length}:${firstId}:${secondId}`;
      const place: AutoMovieGeometryRigReadingOperations.ReadingPath = ["bodies", body, "rig", "materials", material, "pairs", row, field];
      const first = known.get(key);
      if (first === undefined) known.set(key, [value, place]);
      else if (first[0] !== value)
        AutoMovieGeometryRigReadingOperations.addFinding(report, {
          told: true, kind: "conflict", segments: place, value, expected: `${first[0]}, as at ${first[1].join(".")}`,
          reason: `The ${field} of "${id}" and "${pair.with}" is stated twice with unlike values. Where both meet, the number of the side that is named first counts.`, fix: "State the measured one in both places, or in one.",
        });
    }
  })));
}
