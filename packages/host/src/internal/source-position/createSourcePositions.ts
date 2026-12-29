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
 * The bundles and pages of one command share what this returns. Many of them
 * hold the same file, which is parsed once for as long as its text stays.
 *
 * @param root The production's folder.
 */
export function createSourcePositions(root: string): ISourcePositions {
  let positions: ISourcePositions | undefined;
  return (file: string, read: () => string): string | undefined => {
    if (
      !/\.[cm]?[jt]s$/u.test(file) ||
      !path.isAbsolute(file) ||
      path.relative(root, file).split(path.sep).includes("node_modules")
    )
      return undefined;
    positions ??= preparePositions(root);
    return positions(file, read);
  };
}

function preparePositions(root: string): ISourcePositions {
  const parse: IParse | undefined = findParser(root);
  if (parse === undefined) return (): undefined => undefined;

  // Vite and esbuild may name a file through a link. Node names its real path,
  // in which its loader keeps a short Windows name that the system would expand.
  const folders: readonly string[] = [
    ...new Set([
      path.resolve(root),
      realpathSync(root),
      realpathSync.native(root),
    ]),
  ];
  const caches: readonly string[] = folders.map((folder: string): string =>
    readProductionLayout(folder).cache(""),
  );
  // One text for each file, which its next text replaces.
  const texts: Map<string, IWritten> = new Map();
  return (file: string, read: () => string): string | undefined => {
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
    const name: string = steps.join("/");
    const source: string = read();
    const last: IWritten | undefined = texts.get(name);
    if (last?.source === source) return last.written;
    const text: string = writeSourcePositions(source, name, parse);
    const written: string | undefined = text === source ? undefined : text;
    texts.set(name, { source, written });
    return written;
  };
}

/** What the present text of one file became. */
interface IWritten {
  readonly source: string;

  /** The text with its positions, or undefined when it took none. */
  readonly written: string | undefined;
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
