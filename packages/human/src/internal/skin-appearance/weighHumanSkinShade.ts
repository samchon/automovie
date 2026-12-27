import type { IHumanSkinSurface } from "./IHumanSkinSurface";
import { weighHumanFaceTone } from "./weighHumanFaceTone";

/**
 * Darkness of the skin under the eyes.
 *
 * @returns Null without facial landmarks or normals.
 */
export function weighHumanSkinShade(
  { positions, normals, parts, face }: IHumanSkinSurface,
): Float32Array | null {
  if (face === null || normals === null) return null;
  const facial: [number, number] = [0, 0];
  const out: Float32Array = new Float32Array(positions.length / 3);
  for (let v: number = 0; v < out.length; ++v) {
    weighHumanFaceTone(
      face,
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
      normals[3 * v]!,
      facial,
    );
    out[v] = facial[1];
  }
  for (const v of parts.lining) out[v] = 0;
  return out;
}
