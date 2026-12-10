import * as fs from "node:fs";
import * as path from "node:path";

/**
 * Read the package name of a production already installed in a directory.
 *
 * A reinstall keeps the existing `package.json` and `README.md`, which carry
 * the name, so their name is the one a reinstall writes into any file it adds.
 *
 * @param directory The installation directory.
 * @returns The `name` of the directory's `package.json`, or undefined when the
 *   file is missing or names nothing.
 * @throws If `package.json` exists but cannot be read as JSON, naming the
 *   file.
 */
export function readInstalledProjectName(directory: string): string | undefined {
  const file: string = path.join(directory, "package.json");
  if (!fs.existsSync(file)) return undefined;
  let manifest: unknown;
  try {
    manifest = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`Cannot read the package name in ${file}`, {
      cause: error,
    });
  }
  if (
    typeof manifest !== "object" ||
    manifest === null ||
    !("name" in manifest)
  )
    return undefined;
  const name: unknown = manifest.name;
  return typeof name === "string" && name.trim() !== "" ? name : undefined;
}
