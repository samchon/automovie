import { isLinkedPackage } from "../production/imports/isLinkedPackage";
import { listProductionPackages } from "../production/imports/listProductionPackages";

/**
 * Whether a page of the production loads any package from a linked source
 * folder. One is enough: Vite would serve that package file by file.
 */
export function isProductionLinked(root: string): boolean {
  return listProductionPackages(root).some(isLinkedPackage);
}
