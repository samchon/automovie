/**
 * Existing landmark/perimeter sampling density, independent of display LOD.
 */
export const HUMAN_NECK_SURFACE_SAMPLING_PHASES: readonly number[] = Array.from(
  { length: 256 },
  (_: unknown, i: number): number => (2 * Math.PI * i) / 256,
);
