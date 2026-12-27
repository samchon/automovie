import type { IAutoMovieColor } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";

/**
 * The emissive factor of a glTF material times its strength, or null where it does not
 * glow. A colour channel ends at 1, so a brighter glow keeps its hue and is told.
 *
 * @param factor `emissiveFactor`, black when omitted.
 * @param extension `KHR_materials_emissive_strength`, a strength of 1 when omitted.
 * @param path Address of the material in the file.
 */
export function decodeGltfEmission(
  factor: unknown,
  extension: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieColor | null {
  const stated: unknown = (
    extension as Record<string, unknown> | null | undefined
  )?.emissiveStrength;
  const strength: number =
    typeof stated === "number" ? Math.max(0, stated) : 1;
  const channels: number[] = [0, 1, 2].map((channel: number): number =>
    Math.max(0, (Array.isArray(factor) ? factor[channel] : 0) ?? 0),
  );
  const greatest: number = Math.max(...channels);
  if (greatest === 0 || strength === 0) return null;
  const level: number = greatest * strength;
  if (level > 1)
    findings.push({
      path:
        path +
        (strength > 1
          ? ".extensions.KHR_materials_emissive_strength.emissiveStrength"
          : ".emissiveFactor"),
      reason: `The emission reaches ${level}, and a colour holds at most 1. It was read in the same hue at 1.`,
    });
  const [r, g, b]: number[] = channels.map((channel: number): number =>
    level > 1 ? channel / greatest : channel * strength,
  );
  return { r: r!, g: g!, b: b!, a: 1, hex: null };
}
