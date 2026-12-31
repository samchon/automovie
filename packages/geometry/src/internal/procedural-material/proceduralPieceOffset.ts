import { hashFnv1a32 } from "../counter-random/hashFnv1a32";
import { pcg3d } from "./pcg3d";

export function proceduralPieceOffset(
  seed: number,
  id: string,
  scale: number,
): [number, number, number] {
  const words: [number, number, number] = pcg3d(seed, hashFnv1a32(id), 48);
  // Scale the fractions first so an overflowing span cannot erase small offsets.
  words[0] *= FEATURE_STEP;
  words[1] *= FEATURE_STEP;
  words[2] *= FEATURE_STEP;
  if (scale === 1) return words;
  words[0] *= scale;
  words[1] *= scale;
  words[2] *= scale;
  return words;
}

/**
 * Feature widths per word unit for a spread of 64 features.
 *
 * Two pieces look alike where their offsets differ by less than a feature on all
 * three axes, which two of them do once in some thirty thousand pairs. A shader
 * reads the point in 32-bit floats, and 64 features leave it 2^-18 of a feature.
 */
const FEATURE_STEP: number = 64 / 4294967296;
