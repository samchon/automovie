import { PART_FRAMES } from "../part-templates/PART_FRAMES";

/** The turns of pieces, joints and sites: those of the part frames and further ones for bars. */
export const OBJECT_TURNS = {
  ...PART_FRAMES,
  // Maps local +X -> +Z, +Y -> +Y, +Z -> -X (-90 deg about +Y).
  X_TO_POS_Z: [0, -Math.SQRT1_2, 0, Math.SQRT1_2],
  // Maps local +X -> +Z, +Y -> -Y, +Z -> +X (180 deg about (1, 0, 1)).
  X_TO_POS_Z_DOWN: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
  // Maps local +X -> +Y, +Y -> +X, +Z -> -Z (180 deg about (1, 1, 0)).
  UPRIGHT_FACING_POS_X: [Math.SQRT1_2, Math.SQRT1_2, 0, 0],
  // Maps local +X -> +Y, +Y -> +Z, +Z -> +X (120 deg about (1, 1, 1)).
  UPRIGHT_FACING_POS_Z: [0.5, 0.5, 0.5, 0.5],
  // Maps local +X -> +Y, +Y -> -Z, +Z -> -X (120 deg about (-1, -1, 1)).
  UPRIGHT_FACING_NEG_Z: [-0.5, -0.5, 0.5, 0.5],
  // Maps local +X -> -Y, +Y -> -Z, +Z -> +X (120 deg about (-1, 1, -1)).
  DOWN_FACING_NEG_Z: [-0.5, 0.5, -0.5, 0.5],
  // Maps local +X -> -Y, +Y -> +Z, +Z -> -X (120 deg about (1, -1, -1)).
  DOWN_FACING_POS_Z: [0.5, -0.5, -0.5, 0.5],
  // Maps local +X -> -X, +Y -> -Z, +Z -> -Y (180 deg about (0, -1, 1)).
  NEG_X_FACING_NEG_Z: [0, -Math.SQRT1_2, Math.SQRT1_2, 0],
} as const satisfies Readonly<
  Record<string, readonly [number, number, number, number]>
>;
