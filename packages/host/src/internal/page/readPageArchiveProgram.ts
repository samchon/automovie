import { hashText } from "../file/hashText";
import type { IBundleStore } from "./IBundleStore";
import type { IPageArchiveProgram } from "./IPageArchiveProgram";
import { PAGE_ARCHIVE_REPORT } from "./PAGE_ARCHIVE_REPORT";
import { bundlePageArchivePreparation } from "./bundlePageArchivePreparation";
import { resolvePrepareEsbuild } from "./resolvePrepareEsbuild";

/**
 * Bundle a preparation entry, and identify the program by its bundle.
 *
 * The bundle holds every source that can decide the archive and nothing else, so an
 * edit elsewhere in a linked checkout keeps what is stored, and the child runs the very
 * text that the address was taken from. A program that cannot be bundled is not
 * verified, and the identity of the whole SDK stands for it.
 *
 * @param root The production root, resolved.
 * @param entry The entry module's absolute path.
 * @param sdk The present SDK identity.
 * @param bundles The scripts of that SDK, bundled once for each entry.
 */
export async function readPageArchiveProgram(
  root: string,
  entry: string,
  sdk: string,
  bundles: ReturnType<IBundleStore["open"]>,
): Promise<IPageArchiveProgram> {
  const resolved = await resolvePrepareEsbuild(root, entry);
  if (!resolved.success) return { identity: sdk, bundle: resolved };
  const { esbuild, buildRoot } = resolved;
  try {
    const script: string = await bundles(`${buildRoot}\0${entry}`, () =>
      bundlePageArchivePreparation(esbuild, buildRoot, entry, PAGE_ARCHIVE_REPORT));
    return {
      identity: hashText(script),
      bundle: { success: true, script, esbuild, root: buildRoot },
    };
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
