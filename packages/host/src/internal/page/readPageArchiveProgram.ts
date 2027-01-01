import * as path from "node:path";

import { hashText } from "../file/hashText";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IBundleStore } from "./IBundleStore";
import type { IPageArchiveProgram } from "./IPageArchiveProgram";
import { PAGE_ARCHIVE_REPORT } from "./PAGE_ARCHIVE_REPORT";
import { bundlePageArchivePreparation } from "./bundlePageArchivePreparation";
import { keepBundledRecord } from "./keepBundledRecord";
import { resolvePrepareEsbuild } from "./resolvePrepareEsbuild";

/**
 * Bundle a preparation entry, and identify the program by its bundle.
 *
 * The bundle holds every source that can decide the archive and nothing else, so an
 * edit elsewhere in a linked checkout keeps what is stored, and the child runs the very
 * text that the address was taken from. The next process takes it from the production's cache while
 * its verified sources and settings stand. A warm in-memory program is verified against
 * its recorded content states on every reuse. A program that cannot be bundled is not
 * verified, and the identity of the whole SDK stands for it.
 *
 * @param root The production root, resolved.
 * @param entry The entry module's absolute path.
 * @param sdk The present SDK identity.
 * @param bundles The programs of that SDK, bundled and identified once for each entry.
 * @param replace Whether nothing that was bundled before may answer.
 * @param resolve The server's entry-specific build root and esbuild installation.
 */
export async function readPageArchiveProgram(
  root: string,
  entry: string,
  sdk: string,
  bundles: ReturnType<IBundleStore<IPageArchiveProgram>["open"]>,
  replace: boolean,
  resolve: typeof resolvePrepareEsbuild = resolvePrepareEsbuild,
): Promise<IPageArchiveProgram> {
  try {
    return await bundles(
      entry,
      async (): Promise<IPageArchiveProgram> => {
        const resolved = await resolve(root, entry);
        if (!resolved.success) throw new Error(resolved.message);
        const { esbuild, buildRoot } = resolved;
        const key: string = JSON.stringify([root, buildRoot, entry, esbuild.version, "node-cjs-es2022", PAGE_ARCHIVE_REPORT]);
        const kept: string = path.join(
          readProductionLayout(root).cache("archive-programs"),
          `${hashText(key).slice(-64)}.json`,
        );
        const record = await keepBundledRecord(kept, replace, (tell) =>
          bundlePageArchivePreparation(
            esbuild,
            buildRoot,
            entry,
            PAGE_ARCHIVE_REPORT,
            tell,
          ),
        );
        return {
          identity: record.identity,
          bundle: { success: true, script: record.script, esbuild, root: buildRoot },
          verify: (): boolean => record.verify(),
        };
      },
      (program: IPageArchiveProgram): boolean =>
        program.verify === undefined ? true : program.verify(),
    );
  } catch (error) {
    return {
      identity: sdk,
      bundle: {
        success: false,
        type: "build",
        message: error instanceof Error ? error.message : String(error),
      },
      verify: (): boolean => false,
    };
  }
}
