import type { IPlacedArchetypeSolid } from "./IPlacedArchetypeSolid";

/** Columns of the identity rotation, shared by axis-aligned solids. */
export const MASS_BASIS: NonNullable<IPlacedArchetypeSolid["axes"]> = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];
