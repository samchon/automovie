import { realpathSync } from "node:fs";
import * as path from "node:path";

import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { ISourcePositions } from "./ISourcePositions";
import type { ISyntaxNode } from "./ISyntaxNode";
import { writeSourcePositions } from "./writeSourcePositions";

/**
 * Prepare the writing of positions into the sources of one production.
 *
 * A position names its file from the production's root, with forward slashes.
 * Installed packages and the pages that the host writes into its cache get
 * none, nor does JSX, whose types Node does not remove. The parser is that of
 * the production's Vite; without one every source stays as it is, for a
 * declaration is valid without its position.
 *
 * @param root The production's folder.
 */
export function createSourcePositions(root: string): ISourcePositions {
  const parse: IParse | undefined = findParser(root);
  if (parse === undefined) return (): undefined => undefined;

  // Vite and esbuild may name a file through a link, Node by its real path.
  const folders: readonly string[] = [
    path.resolve(root),
    realpathSync.native(root),
  ];
  const caches: readonly string[] = folders.map((folder: string): string =>
    readProductionLayout(folder).cache(""),
  );
  return (file: string, read: () => string): string | undefined => {
    if (!/\.[cm]?[jt]s$/u.test(file) || !path.isAbsolute(file))
      return undefined;
    const folder: string | undefined = folders.find((folder) =>
      isProductionCheckPathWithin(folder, file),
    );
    if (
      folder === undefined ||
      caches.some((cache) => isProductionCheckPathWithin(cache, file))
    )
      return undefined;
    const steps: string[] = path.relative(folder, file).split(path.sep);
    if (steps.includes("node_modules")) return undefined;
    const source: string = read();
    const written: string = writeSourcePositions(
      source,
      steps.join("/"),
      parse,
    );
    return written === source ? undefined : written;
  };
}

/** Take the parser that the production's Vite exports, if it has one. */
function findParser(root: string): IParse | undefined {
  try {
    return loadProductionDependency<IVite>(root, "vite").parseAst;
  } catch {
    // A command that needs Vite reports its absence itself.
    return undefined;
  }
}

/** Reads JavaScript as an ESTree program. */
type IParse = (code: string) => ISyntaxNode;

/** The part of Vite that is read here. A version before 5.1 lacks it. */
interface IVite {
  readonly parseAst?: IParse;
}
