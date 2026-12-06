/*
 * Admission and final reduction of a mass-property record.
 */
/**
 * Admit total body mass before allocation or a moment calculation.
 *
 * @param value Total mass, kilograms.
 * @throws {Error} Unless mass is positive.
 */
export function massArchetypeMassRecord(value: number): void {
  if (value <= 0)
    throw new Error("Mass properties need a positive total mass");
}
