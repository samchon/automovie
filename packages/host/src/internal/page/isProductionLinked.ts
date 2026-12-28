import type { IProductionPackage } from "../production/imports/IProductionPackage";
import { isLinkedPackage } from "../production/imports/isLinkedPackage";

/**
 * Whether a page of the production loads any package from a linked source
 * folder. One is enough: Vite would serve that package file by file.
 *
 * @param packages What the production has installed.
 */
export function isProductionLinked(
  packages: readonly IProductionPackage[],
): boolean {
  return packages.some(isLinkedPackage);
}
