import { HUMAN_TRUNK_INGUINAL_FOLD_SAMPLES } from "./HUMAN_TRUNK_INGUINAL_FOLD_SAMPLES";

/**
 * The fold's softness.
 *
 * @param pitch The ring's control pitch at the crotch, mm.
 * @param gap The rows' spacing where the fold runs, mm.
 * @returns The softness, mm.
 */
export function humanTrunkInguinalFoldSoftness(
  pitch: number,
  gap: number,
): number {
  return HUMAN_TRUNK_INGUINAL_FOLD_SAMPLES * Math.max(pitch, gap);
}
