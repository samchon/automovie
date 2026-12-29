import type { Dirent } from "node:fs";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { IDropped } from "../file/IDropped";
import { dropUnused } from "../file/dropUnused";
import { hashBytes } from "../file/hashBytes";
import { readErrorCode } from "../file/readErrorCode";
import type { IStorageLimit } from "../production/IStorageLimit";
import type { IRenderCheckpointTrim } from "./IRenderCheckpointTrim";
import type { IStoredRenderCheckpoint } from "./IStoredRenderCheckpoint";
import { releaseRenderOutput } from "./releaseRenderOutput";
import { reserveRenderOutput } from "./reserveRenderOutput";

/**
 * Bring the checkpoints below a user's folder within a limit.
 *
 * The folder belongs to the user, so only what `openRenderCheckpoint` wrote goes:
 * the frames, flows and manifest, with those set aside as damaged, of a folder
 * with the name the host gives and a manifest whose digest holds. A folder with any other file in it stays with that
 * file. The checkpoint of the present render counts for the limit and stays, and
 * so does one that another render has open.
 *
 * @param directory The folder that holds one folder for each set of inputs.
 * @param current The folder of the present render.
 * @param now The present time, in milliseconds since 1970.
 */
export async function trimRenderCheckpoints(
  directory: string,
  current: string,
  limit: IStorageLimit,
  now: number = Date.now(),
): Promise<IRenderCheckpointTrim> {
  const checkpoints: readonly IStoredRenderCheckpoint[] =
    await listCheckpoints(directory);
  const { dropped }: IDropped<IStoredRenderCheckpoint> = await dropUnused(
    checkpoints,
    limit,
    now,
    async (checkpoint: IStoredRenderCheckpoint): Promise<boolean> =>
      checkpoint.folder !== current && (await drop(checkpoint)),
  );
  const removed: Set<IStoredRenderCheckpoint> = new Set(dropped);
  return {
    dropped,
    former: checkpoints.filter(
      (checkpoint: IStoredRenderCheckpoint): boolean =>
        checkpoint.folder !== current && !removed.has(checkpoint),
    ),
  };
}

async function listCheckpoints(
  directory: string,
): Promise<readonly IStoredRenderCheckpoint[]> {
  const found: IStoredRenderCheckpoint[] = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || !CHECKPOINT_FOLDER.test(entry.name)) continue;
    const folder: string = path.join(directory, entry.name);
    try {
      const manifest: string = path.join(folder, MANIFEST);
      const text: Buffer = await fs.readFile(manifest);
      if (hashBytes(text.subarray(64)) !== text.subarray(0, 64).toString())
        continue;
      const otherFiles: string[] = (
        await fs.readdir(folder, { withFileTypes: true })
      )
        .filter(
          (file: Dirent): boolean =>
            file.isFile() && CHECKPOINT_FILE.test(file.name),
        )
        .map((file: Dirent): string => file.name);
      const manifestStat: Awaited<ReturnType<typeof fs.lstat>> =
        await fs.lstat(manifest);
      let bytes: number = manifestStat.size;
      for (const file of otherFiles)
        bytes += (await fs.lstat(path.join(folder, file))).size;
      found.push({
        folder,
        files: [...otherFiles, MANIFEST],
        bytes,
        usedAt: manifestStat.mtimeMs,
      });
    } catch (error) {
      // No checkpoint, or another trim was faster.
      if (readErrorCode(error) !== "ENOENT") throw error;
    }
  }
  return found;
}

/** Remove a checkpoint unless a render has it open or used it since. */
async function drop({
  folder,
  files,
  usedAt,
}: IStoredRenderCheckpoint): Promise<boolean> {
  const lock: string = path.join(folder, ".render-checkpoint");
  let staging: string | undefined;
  let ticket: string | undefined;
  let gone: boolean = false;
  try {
    staging = await fs.mkdtemp(path.join(folder, ".render-"));
    ticket = await reserveRenderOutput(staging, lock, folder);
    if ((await fs.lstat(path.join(folder, MANIFEST))).mtimeMs === usedAt) {
      // The manifest goes last, so a trim that stops leaves a checkpoint that
      // lacks frames and is found again.
      for (const file of files) await fs.rm(path.join(folder, file));
      gone = true;
    }
  } catch (error) {
    const code: string | undefined = readErrorCode(error);
    if (code === "ENOENT") gone = true;
    // Another render holds it, or Windows holds one of its files open.
    else if (
      !["AUTOMOVIE_RESERVED", "EBUSY", "EPERM", "EACCES"].includes(code ?? "")
    )
      throw error;
  } finally {
    if (ticket !== undefined) await releaseRenderOutput(lock, ticket);
    if (staging !== undefined)
      await fs.rm(staging, { recursive: true, force: true });
  }
  if (gone)
    await fs.rmdir(folder).catch((error: unknown): void => {
      // A file that is not the host's, or a render that begins again there.
      if (
        !["ENOENT", "ENOTEMPTY", "EEXIST", "EBUSY", "EPERM"].includes(readErrorCode(error) ?? "")
      )
        throw error;
    });
  return gone;
}

/** The file of a checkpoint that names its inputs. */
const MANIFEST: string = "manifest.bin";

/** Name of a checkpoint folder written by `openRenderCheckpoint`. */
const CHECKPOINT_FOLDER: RegExp = /^[0-9a-f]{16}$/u;

/** Owned frame, flow or damaged checkpoint file name beside the manifest. */
const CHECKPOINT_FILE: RegExp =
  /^(?:(?:frame|flow)-(?:0|[1-9]\d*)\.(?:bin|damaged)|manifest\.damaged)$/u;
