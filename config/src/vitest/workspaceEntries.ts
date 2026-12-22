import * as fs from "node:fs";
import * as path from "node:path";

/**
 * List the source files that workspace packages export.
 *
 * @param root The folder of the package whose dependencies are followed. It
 * and every workspace package it reaches are listed.
 * @returns The absolute paths, without repeats.
 */
export function workspaceEntries(root: string): string[] {
  const entries: Set<string> = new Set();
  const visited: Set<string> = new Set();
  const visit = (folder: string): void => {
    if (visited.has(folder)) return;
    visited.add(folder);
    const manifest: IManifest = JSON.parse(
      fs.readFileSync(path.join(folder, "package.json"), "utf8"),
    );
    for (const target of manifest.exports ? Object.values(manifest.exports) : [manifest.main])
      if (target !== undefined && /\.[cm]?tsx?$/u.test(target))
        entries.add(path.join(folder, target));
    for (
      const name of
      Object.keys({
        ...manifest.dependencies,
        ...manifest.devDependencies,
      })
    ) {
      const link: string = path.join(folder, "node_modules", name);
      if (!fs.existsSync(link)) continue;
      const real: string = fs.realpathSync(link);
      if (!real.split(path.sep).includes("node_modules")) visit(real);
    }
  };
  visit(fs.realpathSync(root));
  return [...entries];
}

/** The manifest fields that name a workspace package's sources and links. */
interface IManifest {
  main?: string;
  exports?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}
