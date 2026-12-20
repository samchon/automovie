/** Synthetic tabletop specimens for handling and placement tests, in metres and kilograms. */
export const TABLETOP_INPUTS = {
  card: { thickness: 0.0003, mass: 0.0018 },
  board: { square: 0.055, border: 0.02, thickness: 0.015, mass: 1.2 },
  chip: { diameter: 0.039, thickness: 0.0033, mass: 0.01 },
  easel: { width: 0.5, height: 0.6, centre: 1.35, mass: 6 },
  pieces: { king: 0.048, queen: 0.043, bishop: 0.035, knight: 0.031, rook: 0.028, pawn: 0.025 },
  tray: { mass: 0.7, wall: 0.012 },
  basket: { mass: 0.55, wall: 0.012, grip: 0.025, clearance: 0.12 },
} as const;
