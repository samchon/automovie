import * as fs from "node:fs";
import * as path from "node:path";

import { readPackageName } from "./readPackageName";

/**
 * Find the packages beside the local packages a workspace depends on.
 *
 * Reads the manifest of each folder beside a linked package, as pnpm finds the
 * packages of a workspace, so a folder may have any name.
 *
 * @param directory The folder of the workspace file.
 * @param specifiers Dependency specifiers. One that names no local package
 *   folder, such as a range or an archive, is passed over.
 * @returns Each package's name with a specifier of the same protocol.
 * @throws When a manifest there is not JSON.
 */
export function findLinkedSiblings(
  directory: string,
  specifiers: Iterable<string>,
): ReadonlyMap<string, string> {
  const siblings: Map<string, string> = new Map();
  // The first specifier of a name counts, so a folder that was listed gives nothing new.
  const listed: Set<string> = new Set();
  for (const specifier of specifiers) {
    const [, protocol, target]: readonly (string | undefined)[] =
      LOCAL.exec(specifier) ?? [];
    if (protocol === undefined || target === undefined) continue;
    const linked: string = path.resolve(directory, target);
    const parent: string = path.dirname(linked);
    if (listed.has(parent)) continue;
    const first: string | null = readPackageName(linked);
    if (first === null) continue;
    listed.add(parent);
    for (const entry of fs.readdirSync(parent)) {
      const folder: string = path.join(parent, entry);
      const name: string | null = folder === linked
        ? first
        : readPackageName(folder);
      if (name !== null && !siblings.has(name))
        siblings.set(
          name,
          `${protocol}:${path.relative(directory, folder).split(path.sep).join("/")}`,
        );
    }
  }
  return siblings;
}

/** A pnpm specifier whose protocol can hold a folder. */
const LOCAL: RegExp = /^(link|file|workspace):(.+)$/u;
