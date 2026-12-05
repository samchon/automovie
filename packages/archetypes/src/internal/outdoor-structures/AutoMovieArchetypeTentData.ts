/**
 * UNHCR's family tent, read in its specification.
 */
const UNHCR: string =
  'UNHCR Family Tent, eco-design (SH-TE-10028), specification (https://www.unhcr.org/sites/default/files/2025-02/family-tent-eco-design.pdf): outer frame "Centre height: 2.2 m / Width: 4 m / Ridge length: 4 m / Side wall height: 1.25 - 1.40 m / Door height: 1.4 m / Centre base length: 6.6 m" (p. 9), its drawing\'s 1.40 m end width (p. 5); outer "Door size: W 1.3 x H 1.4 m" (p. 10); inner doors "1 m wide and 1.75 m high from the floor" (p. 12); "approximately 49-53 kg" packed (p. 6)';

export const AutoMovieArchetypeTentData = {
  UNHCR,
} as const;
