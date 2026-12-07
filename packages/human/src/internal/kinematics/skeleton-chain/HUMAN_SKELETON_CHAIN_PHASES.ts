/** Phases sampling a section for perimeters and extremities. */
export const HUMAN_SKELETON_CHAIN_PHASES: number[] = Array.from(
  { length: 96 },
  (_: unknown, i: number): number => (2 * Math.PI * i) / 96,
);
