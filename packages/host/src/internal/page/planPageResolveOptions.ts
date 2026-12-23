import { AutoMovieGeometryText } from "@automovie/geometry";

import type { AutoMovieHostProductionPage } from "../../production/AutoMovieHostProductionPage";
import type { IProductionPackage } from "../production/imports/IProductionPackage";
import { listProductionPackages } from "../production/imports/listProductionPackages";
import { locateProductionPackage } from "../production/imports/locateProductionPackage";

/**
 * Load one copy of each library that a package expects its host to share.
 *
 * A package names such a library in `peerDependencies` (npm, "package.json",
 * `peerDependencies`): two copies would, for example, hold two sets of Three
 * prototypes. Vite 7.3.8 resolves deduplicated packages from the page root and
 * walks its ancestor node_modules folders (`tryNodeResolve` and
 * `resolvePackageData`), so a library that is not installed there keeps the
 * resolution from its importer.
 */
export function planPageResolveOptions(
  root: string,
): AutoMovieHostProductionPage.IResolveOptions {
  const shared: Set<string> = new Set(
    listProductionPackages(root).flatMap(
      ({ manifest }: IProductionPackage): string[] =>
        Object.keys(manifest.peerDependencies ?? {}),
    ),
  );
  return {
    dedupe: [...shared]
      .filter(
        (name: string): boolean =>
          locateProductionPackage(root, name, "production") !== null,
      )
      .sort(AutoMovieGeometryText.compareCodeUnits),
  };
}
