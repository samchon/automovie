import * as fs from "node:fs";
import * as path from "node:path";

/** The nearest folder at or above a source with a manifest of its own. */
export function packageFolder(
  folder: string,
  known: Map<string, string>,
): string {
  let found: string | undefined = known.get(folder);
  if (found === undefined) {
    const parent: string = path.dirname(folder);
    found =
      parent === folder || fs.existsSync(path.join(folder, "package.json"))
        ? folder
        : packageFolder(parent, known);
    known.set(folder, found);
  }
  return found;
}
