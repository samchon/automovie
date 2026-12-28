import { AutoMovieGeometryText } from "@automovie/geometry";

import type { AutoMovieHostProductionPage } from "../../production/AutoMovieHostProductionPage";
import type { IProductionPackage } from "../production/imports/IProductionPackage";
import { createPackageLocator } from "../production/imports/createPackageLocator";
import { listProductionPackages } from "../production/imports/listProductionPackages";

/**
 * Load one copy of each library that a package expects its host to share.
 *
 * A package names such a library in `peerDependencies` (npm, "package.json",
 * `peerDependencies`): two copies would, for example, hold two sets of Three
 * prototypes. Vite 7.3.8 resolves deduplicated packages from the page root and
 * walks its ancestor node_modules folders (`tryNodeResolve` and
 * `resolvePackageData`), so a library that is not installed there keeps the
 * resolution from its importer.
 *
 * @param packages What the production has installed. Whoever has listed it hands
 *   it over.
 */
export function planPageResolveOptions(
  root: string,
  packages: readonly IProductionPackage[] = listProductionPackages(root),
): AutoMovieHostProductionPage.IResolveOptions {
  const shared: Set<string> = new Set(
    packages.flatMap(({ manifest }: IProductionPackage): string[] =>
      Object.keys(manifest.peerDependencies ?? {}),
    ),
  );
  const find: (name: string) => string | null =
    createPackageLocator("production")(root);
  return {
    dedupe: [...shared]
      .filter((name: string): boolean => find(name) !== null)
      .sort(AutoMovieGeometryText.compareCodeUnits),
  };
}
