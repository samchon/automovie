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
 * @throws Listing the missing film, record or case sources.
 */
export function assertFilmCatalogLayout(
  location: string,
  required: boolean,
): boolean {
  const { film, record, cases } = CATALOG_FILES;
  const films: string[] = selectFiles(location, [film]);
  const sources: string[] = selectFiles(location, [cases, "!**/*.d.ts"]);
  if (!required && films.length === 0 && sources.length === 0) return false;

  const callable = (file: string): boolean =>
    exportsCallable(path.join(location, file));
  const missing: string[] = [
    ...(films.some(callable) ? [] : [film]),
    ...(selectFiles(location, [record]).length > 0 ? [] : [record]),
    ...(sources.some(callable) ? [] : [cases]),
  ];
  if (missing.length !== 0)
    throw new Error(
      `Review catalog is incomplete. Missing: ${missing.join(", ")}`,
    );
  return true;
}
