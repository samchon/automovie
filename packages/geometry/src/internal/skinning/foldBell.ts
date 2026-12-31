import { smoothstep } from "../unit-step/smoothstep";

/**
 * The share of a fold along one axis: whole up to the plateau, then falling smoothly to zero.
 *
 * @param distance Distance from the middle of the fold, relative to its radius along the axis.
 * @param plateau Part of the radius up to which the share is whole, below 1.
 */
export function foldBell(distance: number, plateau: number): number {
  return smoothstep(
    Math.min(1, Math.max(0, (1 - Math.abs(distance)) / (1 - plateau))),
  );
}
