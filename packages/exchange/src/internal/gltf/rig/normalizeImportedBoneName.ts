/**
 * Lowercase an imported node name and remove its Mixamo prefix and separators.
 */
export function normalizeImportedBoneName(name: string): string {
  return name
    .toLowerCase()
    .replace(/^mixamorig:?/u, "")
    .replace(/[\s_.:|-]/gu, "");
}
