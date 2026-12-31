import * as path from "node:path";

import { hashText } from "../file/hashText";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IBundleStore } from "./IBundleStore";
import type { IPageArchiveProgram } from "./IPageArchiveProgram";
import { PAGE_ARCHIVE_REPORT } from "./PAGE_ARCHIVE_REPORT";
import { bundlePageArchivePreparation } from "./bundlePageArchivePreparation";
import { keepBundledScript } from "./keepBundledScript";
import { resolvePrepareEsbuild } from "./resolvePrepareEsbuild";

/**
 * Bundle a preparation entry, and identify the program by its bundle.
 *
 * The bundle holds every source that can decide the archive and nothing else, so an
 * edit elsewhere in a linked checkout keeps what is stored, and the child runs the very
 * text that the address was taken from. The next process takes it from the production's cache while
 * its sources stand. A program that cannot be bundled is not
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
    return await bundles(entry, async (): Promise<IPageArchiveProgram> => {
      const resolved = await resolve(root, entry);
      if (!resolved.success) throw new Error(resolved.message);
      const { esbuild, buildRoot } = resolved;
      const key: string = `${buildRoot}\0${entry}`;
      const kept: string = path.join(
        readProductionLayout(root).cache("archive-programs"),
        `${hashText(`${key}\0${esbuild.version}`).slice(-64)}.json`,
      );
      const script: string = await keepBundledScript(kept, replace, (tell) =>
        bundlePageArchivePreparation(
          esbuild,
          buildRoot,
          entry,
          PAGE_ARCHIVE_REPORT,
          tell,
        ),
      );
      return {
        identity: hashText(script),
        bundle: { success: true, script, esbuild, root: buildRoot },
      };
    });
  } catch (error) {
    return {
      identity: sdk,
      bundle: {
        success: false,
        type: "build",
        message: error instanceof Error ? error.message : String(error),
      },
    };
  }
}
