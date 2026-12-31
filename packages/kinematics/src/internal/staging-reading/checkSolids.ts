import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedSet } from "@automovie/interface";

import type { IReading } from "./IReading";

/** Test that the two groups of a meeting have solids and share none by name. */
export function checkSolids(
  reading: IReading,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  a: IAutoMovieResolvedSet,
  b: IAutoMovieResolvedSet,
): void {
  for (const { body, links, solids } of a.parts)
    for (const other of b.parts)
      if (
        other.body === body &&
        (links.some((link: number): boolean => other.links.includes(link)) ||
        solids.some((
        solid: number,
      ): boolean => other.solids.includes(solid)))
      )
        AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
          kind: "conflict", segments: [...segments, "b"], value: reading.staging.bodies[body]!.id, expected: "Two groups without a common solid",
          reason: `Both groups hold the same solids of "${reading.staging.bodies[body]!.id}".`, fix: "Name the parts of each side in only.",
        });
}
