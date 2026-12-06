import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IAutoMovieArchetypeRecord } from "../../core/IAutoMovieArchetypeRecord";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";

/**
 * The record a quadruped's producer published with it
 * (`AutoMovieArchetypeQuadruped.record`), from a leaf module that the readers
 * inside the package import without importing the quadruped's producers.
 * @param animal The animal, at rest or posed.
 * @returns Its record.
 * @throws {AutoMovieArchetypeRefusal} When the animal is no quadruped's.
 */
export function QuadrupedRecord(animal: {
  archetype: string;
  record?: IAutoMovieArchetypeRecord;
}): AutoMovieArchetypeQuadruped.IRecord {
  const found: IAutoMovieArchetypeRecord | undefined = animal.record;
  if (found?.kind !== "quadruped")
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: animal.archetype,
      axis: "animal",
      value: animal.archetype,
      feasible: null,
      reason: `a ${animal.archetype} is no quadruped`,
      fix: "ride an animal createQuadruped builds",
    });
  return found;
}
