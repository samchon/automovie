import fs from "node:fs";
import path from "node:path";

import { CATALOG_FILES } from "./claims/CATALOG_FILES";
import { exportsCallable } from "./exportsCallable";
import { selectFiles } from "./selection/selectFiles";

/**
 * Check the inputs for a separate catalog.
 *
 * An explicit selection always requires its inputs. With composition alone,
 * existing catalog artifacts retain the catalog check. The director verifies
 * registration, playback and the tested conditions at the handoff.
 *
 * @param location Absolute production directory.
 * @param required Whether the production selected the catalog explicitly.
 * @returns Whether the production has a catalog to check.
 * @throws Listing the film, record or case sources that the catalog lacks, and
 *   apart from them the files that exist but state no record, export nothing
 *   callable or cannot be parsed.
 */
export function assertFilmCatalogLayout(
  location: string,
  required: boolean,
): boolean {
  const { film, record, cases } = CATALOG_FILES;
  const films: string[] = selectFiles(location, [film]);
  const sources: string[] = selectFiles(location, [cases, "!**/*.d.ts"]);
  if (!required && films.length === 0 && sources.length === 0) return false;

  const missing: string[] = [];
  const faults: string[] = [];
  const requireCallable = (source: string, files: readonly string[]): void => {
    const barren: string[] = [];
    const unparsed: string[] = [];
    for (const file of files)
      try {
        if (exportsCallable(path.join(location, file))) return;
        barren.push(file);
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        unparsed.push(`Invalid syntax in ${file}: ${error.message}.`);
      }
    missing.push(source);
    if (barren.length !== 0)
      faults.push(`No callable export in ${barren.join(", ")}.`);
    faults.push(...unparsed);
  };

  requireCallable(film, films);
  const records: string[] = selectFiles(location, [record]);
  if (
    !records.some(
      (file: string): boolean =>
        fs.readFileSync(path.join(location, file), "utf8").trim() !== "",
    )
  ) {
    missing.push(record);
    if (records.length !== 0) faults.push(`Empty record in ${records.join(", ")}.`);
  }
  requireCallable(cases, sources);

  if (missing.length !== 0)
    throw new Error(
      [
        `Review catalog is incomplete. Missing: ${missing.join(", ")}`,
        ...faults,
      ].join("\n"),
    );
  return true;
}
