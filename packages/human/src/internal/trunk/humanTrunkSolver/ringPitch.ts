import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";
import { AutoMovieHumanTrunkShapes } from "../../../generation/AutoMovieHumanTrunkShapes";

/*
 * The control pitch of the crotch ring: its perimeter over its 256 controls.
 * Parameter radius: The hip tape over 2 pi, mm.
 * Returns: The pitch, mm.
 */
export function ringPitch(radius: number): number {
  return (
    (2 * Math.PI * AutoMovieHumanTrunkShapes.CROTCH_WIDTH * radius * 1.1) /
    AutoMovieHumanTrunkQuadrant.ORDER
  );
}
