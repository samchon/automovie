import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/** Museum measurements in metres and kilograms. An unreported depth stays absent. */
export function armourRecordDimensions(
  height: number,
  width: number,
  depth: number | null,
  mass: NonNullable<AutoMovieArchetypeArmour.RecordSizes["mass"]>,
) {
  return {
    height,
    width,
    ...(depth === null ? {} : { depth }),
    mass,
  };
}
