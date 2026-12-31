import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * How far two skins are one by their directions alone. Skins that face each
 * other across a gap, as the arm and the side of the chest do, are never one.
 *
 * @param facing Cosine between the ways out of the two.
 */
export function faceHumanSkins(facing: number): number {
  return AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (facing - APART) / (ALIKE - APART));
}
/** Cosines between the ways out of two tubes below which their skins face each other, and above which they run together. */
const APART: number = 0.05;

const ALIKE: number = 0.4;
