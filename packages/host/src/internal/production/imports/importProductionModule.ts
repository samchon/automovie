import { pathToFileURL } from "node:url";

import { importProductionCheckEntry } from "../../production-check/importProductionCheckEntry.mjs";
import { withProductionImports } from "./withProductionImports";

/** Import a TypeScript or JavaScript entry through Node, relative to its production. */
export async function importProductionModule<T>(
  root: string,
  entry: string,
  imports?: ReadonlyMap<string, ReadonlyMap<string, string>>,
  signal?: AbortSignal,
): Promise<T> {
  return withProductionImports(
    root,
    async (): Promise<T> =>
      (await importProductionCheckEntry(pathToFileURL(entry).href)) as T,
    imports,
    signal,
  );
}
