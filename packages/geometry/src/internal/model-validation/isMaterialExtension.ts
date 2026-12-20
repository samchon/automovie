import { MATERIAL_SEGMENTS } from "./MATERIAL_SEGMENTS";

/**
 * Split an extension name on underscores and recognize
 * material/materials/texture/textures segments case-insensitively.
 */
export function isMaterialExtension(name: string): boolean {
  return name
    .split("_")
    .some((segment: string): boolean =>
      MATERIAL_SEGMENTS.has(segment.toLowerCase()),
    );
}
