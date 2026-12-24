import { AutoMovieGeometryText } from "@automovie/geometry";
import { importProductionCheckEntry } from "../production-check/importProductionCheckEntry.mjs";

import type {
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeProvenance,
} from "@automovie/interface";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";
import { hashFile } from "../file/hashFile";
import { withProductionImports } from "../production/imports/withProductionImports";
import type { IMotionTakeGraph } from "./IMotionTakeGraph";
import type { IMotionTakeSourceRecord } from "./IMotionTakeSourceRecord";
import { assertMotionTakeBindings } from "./assertMotionTakeBindings";
import { collectMotionTakeFiles } from "./collectMotionTakeFiles";
import { identifyMotionTakePackages } from "./identifyMotionTakePackages";
import { measureRecordedInstall } from "./measureRecordedInstall";
import { resolveMotionTakePath } from "./resolveMotionTakePath";
import { selectMotionTakeExport } from "./selectMotionTakeExport";

/**
 * Measure and rebuild the source explicitly selected by the production author.
 * A saved manifest can verify input bytes before the source is evaluated.
 *
 * A take saved before package digests were recorded is measured as its record
 * did it, so it still opens and keeps its form.
 */
export async function readMotionTakeSource(
  root: string,
  module: string,
  saved?: Pick<IAutoMovieMotionTake, "source" | "provenance">,
): Promise<IMotionTakeSourceRecord> {
  if (saved && saved.source.module !== module)
    throw new Error(
      "take-provenance: independently selected source differs from the saved source",
    );

  const graph: IMotionTakeGraph = await collectMotionTakeFiles(root, module);
  const measured: Map<string, string> = new Map(
    graph.files.map(({ path, sha256 }): [string, string] => [path, sha256]),
  );
  const expected: Map<string, string> = new Map(
    saved?.provenance.files.map(({ path, sha256 }): [string, string] => [
      path,
      sha256,
    ]),
  );
  if (saved)
    refuseChanges(
      [...measured].map(([reference, digest]): IChange => ({
        subject: `files[${reference}].sha256`,
        saved: expected.get(reference),
        present: digest,
      })),
    );
  for (const [reference, digest] of measured) {
    const loaded: string | undefined = LOADED_FILES.get(
      path.join(root, reference),
    );
    if (loaded !== undefined && loaded !== digest)
      throw new Error(
        `take-provenance: source changed in this process at ${reference}; reopen in a fresh process`,
      );
  }

  const packages: Map<string, string> = await identifyMotionTakePackages(
    root,
    graph.packages,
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
  if (saved) {
    const before: Map<string, string> = new Map(
      recorded.map(({ id, version }): [string, string] => [id, version]),
    );
    refuseChanges(
      [...new Set([...before.keys(), ...installed.keys()])].map(
        (id: string): IChange => ({
          subject: id,
          saved: before.get(id),
          present: installed.get(id),
        }),
      ),
    );
  }
  for (const [id, version] of packages) {
    const loaded: string | undefined = LOADED_INSTALL.get(`${root}\u0000${id}`);
    if (loaded !== undefined && loaded !== version)
      throw new Error(
        `take-provenance: installed dependency changed in this process at ${id}; reopen in a fresh process`,
      );
  }

  const sourcePath: string = await resolveMotionTakePath(root, module, "read");
  for (const [reference, digest] of measured)
    LOADED_FILES.set(path.join(root, reference), digest);
  for (const [id, version] of packages)
    LOADED_INSTALL.set(`${root}\u0000${id}`, version);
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
            saved?.source.export,
          );
        return { name, recipe: await create() };
      },
      graph.imports,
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
  return {
    source: { module, export: name },
    recipe,
    provenance: {
      files,
      providers: [
        ...[...installed].map(([id, version]) => ({ id, version })),
        ...recipe.bindings.map(({ id, version }) => ({ id, version })),
      ],
      seeds: recipe.seeds,
    },
  };
}

/** File digests associated with source modules already loaded by this process. */
const LOADED_FILES: Map<string, string> = new Map();

/** Installed dependency identities already used under each production root. */
const LOADED_INSTALL: Map<string, string> = new Map();

/** One recorded input and what it is now; undefined where one side lacks it. */
interface IChange {
  subject: string;
  saved: string | undefined;
  present: string | undefined;
}

/** Refuse a reopened take with every input that is no longer the saved one. */
function refuseChanges(inputs: readonly IChange[]): void {
  const changed: string[] = inputs
    .filter(({ saved, present }: IChange): boolean => saved !== present)
    .map(
      ({ subject, saved, present }: IChange): string =>
        `${subject} changed since save from ${saved ?? "absent"} to ${present ?? "absent"}`,
    );
  if (changed.length !== 0)
    throw new Error(`take-provenance: ${changed.join("; ")}`);
}
