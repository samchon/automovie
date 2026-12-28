import { createPackageLocator } from "./createPackageLocator";

/**
 * The real folder of the package a name resolves to from a folder, or null.
 *
 * @param scope Where to look: Node's whole lookup, or only the folder's own
 *   ancestors.
 */
export function locateProductionPackage(
  from: string,
  name: string,
  scope: "process" | "production",
): string | null {
  return createPackageLocator(scope)(from)(name);
}
