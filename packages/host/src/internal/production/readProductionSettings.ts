import * as fs from "node:fs";
import * as path from "node:path";

import { parseJsonFile } from "../file/parseJsonFile";
import type { IProductionSettings } from "./IProductionSettings";

/**
 * Read the `automovie` field of a production's `package.json`.
 *
 * The field is external input, so each reader checks the part it uses. A
 * production without the field, or without a manifest, takes every default.
 */
export function readProductionSettings(root: string): IProductionSettings {
  const file: string = path.join(root, "package.json");
  if (!fs.existsSync(file)) return {};
  const manifest = parseJsonFile(fs.readFileSync(file, "utf8"), file) as {
    automovie?: unknown;
  } | null;
  const settings: unknown = manifest?.automovie;
  if (settings === undefined) return {};
  if (
    typeof settings !== "object" ||
    settings === null ||
    Array.isArray(settings)
  )
    throw new Error(`${file}: automovie must be an object.`);
  return settings;
}
