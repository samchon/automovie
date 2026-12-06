import { AutoMovieTemplateScaffold } from "@automovie/template";
import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

/**
 * Complete a workspace file's missing catalog entries atomically.
 *
 * Writes the completed text beside the resolved target, then renames it over
 * the target unless another writer changed the file in between. Leaves no
 * pending file behind.
 *
 * @returns Whether the file now holds entries it lacked.
 * @throws When the file changes during the install; run the command again.
 */
export function completeScaffoldCatalogs(file: string): boolean {
  const target: string = fs.realpathSync(file);
  const source: string = fs.readFileSync(target, "utf8");
  const next: string = AutoMovieTemplateScaffold.renderWorkspace({
    type: "complete",
    directory: path.dirname(file),
    source,
  });
  if (next === source) return false;
  const pending: string = `${target}.${randomUUID()}.tmp`;
  const descriptor: number = fs.openSync(
    pending,
    "wx",
    fs.statSync(target).mode,
  );
  let renamed: boolean = false;
  try {
    try {
      fs.writeFileSync(descriptor, next);
    } finally {
      fs.closeSync(descriptor);
    }
    const current: string = fs.readFileSync(target, "utf8");
    if (current === next) return true;
    if (current !== source)
      throw new Error(`${file} changed during install. Run the command again.`);
    fs.renameSync(pending, target);
    renamed = true;
  } finally {
    if (!renamed) fs.unlinkSync(pending);
  }
  return true;
}
