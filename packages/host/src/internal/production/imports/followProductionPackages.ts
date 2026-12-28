import type { IProductionPackage } from "./IProductionPackage";
import type { createPackageLocator } from "./createPackageLocator";
import { listRuntimeDependencies } from "./listRuntimeDependencies";
import { readProductionPackage } from "./readProductionPackage";

/**
 * Follow packages from the folders that name them through their own runtime
 * dependencies. Each package is looked up from its user's real folder, which
 * also follows pnpm's transitive links. A name that resolves nowhere is left
 * out, since optional and peer packages may be absent.
 *
 * @param locate Finds the packages. One that the caller has already asked looks
 *   at no folder again.
 * @returns Each resolved folder once, in the order first reached.
 */
export function followProductionPackages(
  starts: readonly { from: string; names: readonly string[] }[],
  locate: ReturnType<typeof createPackageLocator>,
): IProductionPackage[] {
  const found: Map<string, IProductionPackage> = new Map();
  function visit(from: string, names: readonly string[]): void {
    if (names.length === 0) return;
    const find: (name: string) => string | null = locate(from);
    for (const name of names) {
      const folder: string | null = find(name);
      if (folder === null || found.has(folder)) continue;
      const pack: IProductionPackage = readProductionPackage(folder);
      found.set(folder, pack);
      visit(folder, listRuntimeDependencies(pack.manifest));
    }
  }
  for (const { from, names } of starts) visit(from, names);
  return [...found.values()];
}
