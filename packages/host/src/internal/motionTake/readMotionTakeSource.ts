import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeProvenance,
} from "@automovie/interface";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";
import type { InstalledFileHash } from "../file/InstalledFileHash";
import { createInstalledFileHash } from "../file/createInstalledFileHash";
import { hashFile } from "../file/hashFile";
import { importProductionCheckEntry } from "../production-check/importProductionCheckEntry.mjs";
import { withProductionImports } from "../production/imports/withProductionImports";
import type { IMotionTakeGraph } from "./IMotionTakeGraph";
import type { IMotionTakeSourceRecord } from "./IMotionTakeSourceRecord";
import { assertMotionTakeBindings } from "./assertMotionTakeBindings";
import { collectMotionTakeFiles } from "./collectMotionTakeFiles";
import { compareMotionTakeInputs } from "./compareMotionTakeInputs";
import { identifyMotionTakePackages } from "./identifyMotionTakePackages";
import { measureRecordedInstall } from "./measureRecordedInstall";
import { motionTakeConstraint } from "./motionTakeConstraint";
import { resolveMotionTakePath } from "./resolveMotionTakePath";
import { selectMotionTakeExport } from "./selectMotionTakeExport";

/**
 * Measure and rebuild the source explicitly selected by the production author.
 *
 * With a saved take, the source is rebuilt as it is today and each input that
 * is no longer the saved one is listed. Without one, an input that changed
 * after this process loaded it is refused, because the record would name bytes
 * that nobody played.
 *
 * A take saved before package digests were recorded is measured as its record
 * did it, so it still opens and keeps its form.
 *
 * @param hash Digests the installed files, which a branch and its original share.
 * @param signal Stops waiting for the source module.
 */
export async function readMotionTakeSource(
  root: string,
  module: string,
  saved?: Pick<IAutoMovieMotionTake, "source" | "provenance">,
  hash: InstalledFileHash = createInstalledFileHash(),
  signal?: AbortSignal,
): Promise<IMotionTakeSourceRecord> {
  const graph: IMotionTakeGraph = await collectMotionTakeFiles(root, module);
  const measured: Map<string, string> = new Map(
    graph.files.map(({ path, sha256 }): [string, string] => [path, sha256]),
  );
  const changes: IAutoMovieConstraintError[] = [];
  function tellReloaded(subject: string, was: string, is: string): void {
    const reason: string = `take-provenance: ${subject}; reopen in a fresh process`;
    if (saved === undefined) throw new Error(reason);
    changes.push(
      motionTakeConstraint(
        "$input.source",
        is,
        `What this process loaded, ${was}.`,
        reason,
        "Reopen the take in a fresh process to play the present input.",
      ),
    );
  }
  for (const [reference, digest] of measured) {
    const loaded: string | undefined = LOADED_FILES.get(
      path.join(root, reference),
    );
    if (loaded !== undefined && loaded !== digest)
      tellReloaded(`source changed in this process at ${reference}`, loaded, digest);
  }

  const packages: Map<string, string> = await identifyMotionTakePackages(
    root,
    graph.packages,
    hash,
  );
  const recorded: IAutoMovieMotionTakeProvenance.IProvider[] =
    saved?.provenance.providers.filter(({ id }): boolean =>
      /^(?:npm|install):/u.test(id),
    ) ?? [];
  const installed: Map<string, string> = recorded.some(
    ({ version }): boolean => !/(?:^| )sha256:/u.test(version),
  )
    ? await measureRecordedInstall(root, graph.packages, recorded)
    : packages;
  for (const [id, version] of packages) {
    const loaded: string | undefined = LOADED_INSTALL.get(`${root}\u0000${id}`);
    if (loaded !== undefined && loaded !== version)
      tellReloaded(`installed dependency changed in this process at ${id}`, loaded, version);
  }

  const sourcePath: string = await resolveMotionTakePath(root, module, "read");
  // Node keeps the first module it loaded, so its digest stays the known one.
  for (const [reference, digest] of measured) {
    const file: string = path.join(root, reference);
    if (!LOADED_FILES.has(file)) LOADED_FILES.set(file, digest);
  }
  for (const [id, version] of packages) {
    const install: string = `${root}\u0000${id}`;
    if (!LOADED_INSTALL.has(install)) LOADED_INSTALL.set(install, version);
  }
  const {
    name,
    recipe,
  }: { name: string; recipe: IAutoMovieHostMotionTakeSource } =
    await withProductionImports(
      root,
      async (): Promise<{
        name: string;
        recipe: IAutoMovieHostMotionTakeSource;
      }> => {
        const { name, create }: ReturnType<typeof selectMotionTakeExport> =
          selectMotionTakeExport(
            (await importProductionCheckEntry(
              pathToFileURL(sourcePath).href,
            )) as Readonly<Record<string, unknown>>,
            module,
            // The export of another module names nothing in this one.
            saved?.source.module === module ? saved.source.export : undefined,
          );
        return { name, recipe: await create() };
      },
      graph.imports,
      signal,
    );
  assertMotionTakeBindings(recipe);

  const files: IAutoMovieMotionTakeProvenance["files"][number][] = [];
  for (const path of [
    ...new Set([...graph.files.map((file) => file.path), ...recipe.assets]),
  ].sort(AutoMovieGeometryText.compareCodeUnits)) {
    const sha256: string =
      measured.get(path) ??
      (await hashFile(await resolveMotionTakePath(root, path, "read")));
    files.push({ path, sha256 });
  }
  const source: IAutoMovieMotionTake["source"] = { module, export: name };
  const provenance: IAutoMovieMotionTakeProvenance = {
    files,
    providers: [
      ...[...installed].map(([id, version]) => ({ id, version })),
      ...recipe.bindings.map(({ id, version }) => ({ id, version })),
    ],
    seeds: recipe.seeds,
  };
  if (saved)
    changes.push(...compareMotionTakeInputs(saved, { source, provenance }));
  return { source, recipe, provenance, changes };
}

/**
 * Digests of the source files as this process first loaded them.
 *
 * It mirrors Node's own module cache, which keeps the first module it loaded for
 * the life of the process. A take read later in the process is therefore compared
 * with what really runs.
 */
const LOADED_FILES: Map<string, string> = new Map();

/**
 * Versions of the installed packages as this process first loaded them, by
 * production root and package. It mirrors Node's module cache as `LOADED_FILES` does.
 */
const LOADED_INSTALL: Map<string, string> = new Map();
