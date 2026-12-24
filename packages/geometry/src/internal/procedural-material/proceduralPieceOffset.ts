import { hashFnv1a32 } from "../counter-random/hashFnv1a32";
import { pcg3d } from "./pcg3d";

/**
 * Features over which the pieces of one pattern are spread along each axis.
 *
 * Two pieces look alike where their offsets differ by less than a feature on all
 * three axes, which two of them do once in some thirty thousand pairs. A shader
 * reads the point in 32-bit floats, and 64 features leave it 2^-18 of a feature.
 */
const SPREAD: number = 64;

export function proceduralPieceOffset(
  seed: number,
  id: string,
  scale: number,
): [number, number, number] {
  const words: [number, number, number] = pcg3d(seed, hashFnv1a32(id), 48);
  const span: number = SPREAD * scale;
  return [
    (words[0] / 4294967296) * span,
    (words[1] / 4294967296) * span,
    (words[2] / 4294967296) * span,
  ];
}
