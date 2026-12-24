import anyAscii from "any-ascii";

import { assertPackageName } from "./assertPackageName";

/**
 * Derive a package name from a folder name in any script.
 *
 * The folder name is spelled in Latin letters, so `장면` gives `jangmyeon`. A
 * name another workspace member holds gets the next free number.
 *
 * @param folder The folder's own name, without its parents.
 * @param taken The package names of the workspace's other members.
 * @throws When the folder name holds nothing to spell, or npm refuses the
 *   result.
 */
export function derivePackageName(
  folder: string,
  taken: ReadonlySet<string> = new Set(),
): string {
  const base: string = anyAscii(folder.normalize("NFC"))
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/gu, "-")
    .replace(/^[-._]+|[-._]+$/gu, "");
  if (base === "")
    throw new Error(
      `The folder name ${JSON.stringify(folder)} gives no package name. Pass one with --name.`,
    );
  let name: string = base;
  for (let index: number = 2; taken.has(name); index++)
    name = `${base}-${index}`;
  return assertPackageName(name);
}
