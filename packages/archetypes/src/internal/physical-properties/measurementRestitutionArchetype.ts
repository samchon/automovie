import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";

import { AutoMovieArchetypeRestitution } from "../../core/AutoMovieArchetypeRestitution";

/** Find an exact published material-pair and impact-speed measurement. */
export function measurementRestitutionArchetype(
  material: AutoMovieArchetypeMaterial.Kind,
  against: AutoMovieArchetypeMaterial.Kind,
  speed: number,
): AutoMovieArchetypeRestitution.IMeasurement | null {
  return (
    AutoMovieArchetypeRestitution.MEASUREMENTS.find(
      (row: AutoMovieArchetypeRestitution.IMeasurement): boolean =>
        row.material === material &&
        row.against === against &&
        Object.is(row.speed, speed),
    ) ?? null
  );
}
