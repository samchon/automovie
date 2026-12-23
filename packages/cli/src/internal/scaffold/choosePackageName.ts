import * as path from "node:path";

import { assertPackageName } from "./assertPackageName";
import { derivePackageName } from "./derivePackageName";
import { readPackageName } from "./readPackageName";

/**
 * Choose an installation's package name: the typed one, else the one its
 * `package.json` holds, which a reinstall keeps, else one derived from its
 * folder.
 *
 * @param directory The absolute installation folder.
 * @param typed The `--name` value, if any.
 * @param taken The package names of the workspace's other members.
 * @throws When the typed name is refused by npm or taken, or none can be
 *   derived.
 */
export function choosePackageName(
  directory: string,
  typed: string | undefined,
  taken: ReadonlySet<string> = new Set(),
): string {
  if (typed === undefined)
    return (
      readPackageName(directory) ??
      derivePackageName(path.basename(directory), taken)
    );
  if (taken.has(typed))
    throw new Error(
      `Another member of this workspace is already named ${JSON.stringify(typed)}. Pass another name with --name.`,
    );
  return assertPackageName(typed);
}
