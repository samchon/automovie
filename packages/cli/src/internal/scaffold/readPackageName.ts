import * as fs from "node:fs";
import * as path from "node:path";

/**
 * Read the package name a folder's `package.json` holds.
 *
 * @returns The name, or null when the file is missing or names nothing.
 * @throws When `package.json` is not JSON, naming the file.
 */
export function readPackageName(directory: string): string | null {
  const file: string = path.join(directory, "package.json");
  if (!fs.existsSync(file)) return null;
  const text: string = fs.readFileSync(file, "utf8");
  let manifest: unknown;
  try {
    manifest = JSON.parse(text);
  } catch (cause) {
    throw new Error(`${file} is not JSON`, { cause });
  }
  if (
    typeof manifest !== "object" ||
    manifest === null ||
    !("name" in manifest)
  )
    return null;
  const name: unknown = manifest.name;
  return typeof name === "string" && name.trim() !== "" ? name : null;
}
