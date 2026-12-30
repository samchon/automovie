/** Stable installation of versioned generators, independent of shared-store use. */
export function generatorInstallation(items?: readonly unknown[]): string | undefined {
  if (!items?.length) return "";
  const versions: string[] = [];
  for (const item of items) {
    if (typeof item !== "object" || item === null || !("version" in item)) return undefined;
    const version: unknown = item.version;
    if (typeof version !== "string" || !version) return undefined;
    versions.push(`v:${version.length}:${version}`);
  }
  return "g:" + versions.join(",");
}
