import type {
  IAutoMovieExportModule,
  IAutoMovieExportResource,
  IAutoMovieExportTimelineModule,
} from "@automovie/interface";
import { realpathSync, statSync } from "node:fs";
import path from "node:path";

import { importProductionModule } from "../production/imports/importProductionModule";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import { withProductionImports } from "../production/imports/withProductionImports";

/**
 * Load one author-selected module without mounting a film or acquiring a lease.
 * Keep native production import resolution available to deferred asset reads.
 */
export async function readExportSource(
  root: string,
  module: string,
  signal?: AbortSignal,
): Promise<IAutoMovieExportModule | IAutoMovieExportTimelineModule> {
  signal?.throwIfAborted();
  const directory: string = realpathSync.native(root);
  const candidate: string = path.resolve(directory, module);
  if (
    path.win32.parse(module).root ||
    module.includes(":") ||
    module.includes("\0") ||
    module.split(/[\\/]/u).includes("..") ||
    !isProductionCheckPathWithin(directory, candidate) ||
    !/\.[cm]?[jt]s$/u.test(module) ||
    /\.d\.[cm]?ts$/u.test(module)
  )
    throw new Error("Select a production-relative TypeScript or JavaScript export module.");
  const entry: string = realpathSync.native(candidate);
  if (
    !isProductionCheckPathWithin(directory, entry) ||
    !statSync(entry).isFile()
  )
    throw new Error("The export module must be a file inside the production.");
  const loaded: Partial<IAutoMovieExportModule & IAutoMovieExportTimelineModule> =
    await importProductionModule<
      Partial<IAutoMovieExportModule & IAutoMovieExportTimelineModule>
    >(directory, entry, undefined, signal);
  const { exportSource, exportRequest, resolveExportResource, exportTimeline }: typeof loaded = loaded;
  if (exportTimeline !== undefined) {
    if (exportSource !== undefined)
      throw new Error("Export exportTimeline and exportSource from separate modules.");
    return { exportTimeline };
  }
  if (typeof exportSource?.acquire !== "function")
    throw new Error("The module must export exportSource with an acquire method or exportTimeline.");
  const source: IAutoMovieExportModule = exportRequest === undefined
    ? { exportSource }
    : { exportSource, exportRequest };
  if (resolveExportResource === undefined) return source;
  if (typeof resolveExportResource !== "function")
    throw new Error("resolveExportResource must be a function when supplied.");
  return {
    ...source,
    resolveExportResource: (
      asset: IAutoMovieExportResource,
      request?: AbortSignal,
    ): Promise<Uint8Array | null> => {
      const active: AbortSignal | undefined = signal && request
        ? AbortSignal.any([signal, request])
        : (signal ?? request);
      return withProductionImports(
        directory,
        (): Promise<Uint8Array | null> => resolveExportResource(asset, active),
        undefined,
        active,
      );
    },
  };
}
