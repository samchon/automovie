import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import { hashFile } from "../file/hashFile";
import { hashText } from "../file/hashText";
import { parseJsonFile } from "../file/parseJsonFile";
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
 * unit. A query without a frame name takes the frame of the production's
 * package. That name is kept apart from a declared one, so a frame called
 * `harbor` is not the frame of the package `harbor`.
 *
 * @throws When the query names no frame and the package has no name.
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
  const frame: IWorldFrame = await readWorldFrame(root, query.frame);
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
      const file: string = path.join(
        path.dirname(recordFile),
        PRODUCTION_FILES.worldRoot,
      );
      await fs.writeFile(file, text);
      return { file, sha256: hashText(text) };
    },
  };
}

/**
 * Take the frame the caller names, or the one of the production's package.
 *
 * @todo Waits for the environment the compiler compiles to carry a frame with an
 *   id, an up axis, metres per unit and an origin, which its declaration then
 *   states. Then the frame is read from the captured scene, and a name is asked
 *   for only when it has none.
 */
async function readWorldFrame(
  root: string,
  name: string | undefined,
): Promise<IWorldFrame> {
  const axes: Pick<IWorldFrame, "up" | "metersPerUnit"> = {
    up: "y",
    metersPerUnit: 1,
  };
  if (name !== undefined) return { source: "declared", id: name, ...axes };
  const file: string = path.join(root, "package.json");
  const manifest: IPackageManifest = parseJsonFile(
    await fs.readFile(file, "utf8"),
    file,
  ) as IPackageManifest;
  if (manifest.name === undefined || manifest.name === "")
    throw new Error(
      `A world root needs a named coordinate frame, and ${file} has no "name"; give the frame's name with --world <name>`,
    );
  return { source: "package", id: manifest.name, ...axes };
}

/** The coordinate frame a world root is measured in. */
interface IWorldFrame {
  /** Whether the caller or the production's package gave the name. */
  source: "declared" | "package";

  /** Name of the frame. */
  id: string;

  /** Axis that points up. */
  up: "y";

  /** Metres that one unit of a coordinate stands for. */
  metersPerUnit: number;
}

/** The package field that names a production's own frame. */
interface IPackageManifest {
  name?: string;
}
