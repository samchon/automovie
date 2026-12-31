import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { IAutoMovieHumanHairHem } from "@automovie/interface";

/**
 * Level of a cut over the middle of the head, metres, from the face round to the nape.
 *
 * @param hem Cut line, in shares of the length.
 * @param height Height of the vertex over the middle of the head, metres.
 * @param length Length of the hair, metres.
 * @param ahead Way forward from the middle of the head to the place.
 * @param aside Way to its side, in the same unit.
 */
export function levelHumanHairHem(
  hem: IAutoMovieHumanHairHem, height: number, length: number, ahead: number, aside: number,
): number {
  const behind: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
    0.9,
    2.7,
    Math.abs(AutoMovieGeometryMath.atan2(aside, ahead)),
  );
  return height - length * ((1 - behind) * hem.front + behind * hem.back);
}
