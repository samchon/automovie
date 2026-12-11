import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import type { IAutoMovieArchetypeRecord } from "../../core/IAutoMovieArchetypeRecord";

/**
 * The record a quadruped's producer published with it
 * (`AutoMovieArchetypeQuadruped.record`), from a leaf module that the readers
 * inside the package import without importing the quadruped's producers.
 * @param animal The animal, at rest or posed.
 * @returns Its record.
 * @throws {IAutoMovieArchetypeError} When the animal is no quadruped's.
 */
export function QuadrupedRecord(animal: {
  archetype: string;
  record?: IAutoMovieArchetypeRecord;
}): AutoMovieArchetypeQuadruped.IRecord {
  const found: IAutoMovieArchetypeRecord | undefined = animal.record;
  if (found?.kind !== "quadruped")
    throw createArchetypeError({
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
