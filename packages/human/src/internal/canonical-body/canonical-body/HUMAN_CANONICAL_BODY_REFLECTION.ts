/**
 * Column-major 4 × 4 reflection that maps (x, y, z) to (z, y, x). Apply it to
 * the parent of a display result to move the Human-frame drawing into the
 * canonical scene.
 */
export const HUMAN_CANONICAL_BODY_REFLECTION: readonly number[] = [
  0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1,
];
