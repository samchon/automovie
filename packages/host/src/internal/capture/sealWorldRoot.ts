import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import { hashFile } from "../file/hashFile";
import { hashText } from "../file/hashText";
import { PRODUCTION_FILES } from "../production/layout/PRODUCTION_FILES";
import type { IWorldRootSeal } from "./IWorldRootSeal";
import type { IWorldRootSealWritten } from "./IWorldRootSealWritten";

/**
 * Seal the inputs a drawn capture measures a world root from, so a retained
 * comparison can prove which source produced each root sample.
 *
 * The input files are hashed before the capture runs and again after it
 * writes its record. The record's `section.worldRoot` carries the role, the
 * entity and root path, the world frame and the digest of the input names and
 * their first hashes. The manifest written beside the record repeats that
 * source with the record's digest and both hashes of every input. A file
 * changed during the capture shows as different hashes, which the comparison
 * reports as stale.
 *
 * The frame digest covers the frame's name, its up axis and its metres per
 * unit. Every world is measured in metres with y up, so only the name differs.
 */
export async function sealWorldRoot(
  root: string,
  files: readonly string[],
  query: AutoMovieHostCapture.IWorldRootQuery,
): Promise<IWorldRootSeal> {
  const names: string[] = files.map((file: string): string =>
    path.relative(root, path.resolve(root, file)).split(path.sep).join("/"),
  );
  const before: string[] = await Promise.all(
    names.map((name: string): Promise<string> =>
      hashFile(path.join(root, name)),
    ),
  );
  const frame: IWorldFrame = { id: query.frame, up: "y", metersPerUnit: 1 };
  const source: IAutoMovieRetainedWorldRootComparison.ISource = {
    role: query.role,
    entity: query.path.split("/")[0]!,
    rootPath: query.path,
    worldFrameSha256: hashText(JSON.stringify(frame)),
    manifestSha256: hashText(
      JSON.stringify(
        names.map((name: string, k: number): [string, string] => [
          name,
          before[k]!,
        ]),
      ),
    ),
  };
  return {
    section: { worldRoot: source },
    async finish(
      recordFile: string,
      recordText: string,
    ): Promise<IWorldRootSealWritten> {
      const inputs: IAutoMovieRetainedWorldRootComparison.IInputFile[] =
        await Promise.all(
          names.map(
            async (
              name: string,
              k: number,
            ): Promise<IAutoMovieRetainedWorldRootComparison.IInputFile> => ({
              file: name,
              beforeSha256: before[k]!,
              afterSha256: await hashFile(path.join(root, name)),
            }),
          ),
        );
      const sealed: IAutoMovieRetainedWorldRootComparison.IManifest = {
        version: 1,
        recordSha256: hashText(recordText),
        source,
        inputs,
      };
      const text: string = JSON.stringify(sealed, null, 2) + "\n";
      const dir: string = path.dirname(recordFile);
      const file: string = path.join(dir, PRODUCTION_FILES.worldRoot);
      const staging: string = await fs.mkdtemp(path.join(dir, ".seal-"));
      try {
        const pending: string = path.join(staging, PRODUCTION_FILES.worldRoot);
        await fs.writeFile(pending, text, "utf8");
        await fs.rename(pending, file);
      } finally {
        await fs.rm(staging, { recursive: true, force: true });
      }
      return { file, sha256: hashText(text) };
    },
  };
}

/** The coordinate frame a world root is measured in. */
interface IWorldFrame {
  /** Name of the frame. */
  id: string;

  /** Axis that points up. */
  up: "y";

  /** Metres that one unit of a coordinate stands for. */
  metersPerUnit: number;
}
