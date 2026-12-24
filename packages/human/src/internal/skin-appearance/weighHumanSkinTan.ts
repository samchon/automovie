import type { IHumanSkinSurface } from "./IHumanSkinSurface";
import { mottleHumanSkin } from "./mottleHumanSkin";

/**
 * Unevenness of the melanin over the whole skin, on both sides of zero, by a pattern of its
 * own beside that of the blood.
 *
 * @returns Null without facial landmarks, as the unevenness of the blood, so that neither
 *   shows alone.
 */
export function weighHumanSkinTan(
  { positions, parts, face, seed }: IHumanSkinSurface,
): Float32Array | null {
  if (face === null) return null;
  const out: Float32Array = new Float32Array(positions.length / 3);
  for (let v: number = 0; v < out.length; ++v)
    out[v] = MELANIN *
      mottleHumanSkin(positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!, seed + STREAM);
  for (const v of parts.lining) out[v] = 0;
  return out;
}

/** ESTIMATE: spread of the melanin between its patches, over the full tan. */
const MELANIN: number = 0.8;

/** Own: step from the pattern of the blood to that of the melanin. */
const STREAM: number = 15485863;
