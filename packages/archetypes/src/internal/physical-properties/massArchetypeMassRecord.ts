/*
 * Admission and final reduction of a mass-property record.
 */
/**
 * Admit total body mass before allocation or a moment calculation.
 * Parameter value: Total mass, kilograms.
 * Unless mass is positive.
 */
export function massArchetypeMassRecord(value: number): void {
  if (value <= 0)
    throw new Error("Mass properties need a positive total mass");
}
