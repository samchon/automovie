import type { ExportTarget } from "./ExportTarget";

/** Every file an export target names, whatever its condition. */
export function exportTargets(target: ExportTarget | undefined): string[] {
  if (typeof target === "string") return [target.replace(/^\.\//u, "")];
  if (target === null || target === undefined) return [];
  return Object.values(target).flatMap(exportTargets);
}
