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
import { formerRenderCheckpoints } from "./formerRenderCheckpoints";
import { releaseRenderOutput } from "./releaseRenderOutput";
import { reserveRenderOutput } from "./reserveRenderOutput";

/**
 * Bring the checkpoints below a user's folder within a limit.
 *
 * The folder belongs to the user, so only what `openRenderCheckpoint` wrote goes:
 * the frames, flows, manifest and manifest recovery record, with frames and the
 * manifest set aside as damaged, of a folder with the name the host gives and a
 * manifest whose digest holds. A folder with any other file in it stays with that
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
  const checkpoints: readonly ICandidate[] =
    await listCheckpoints(directory);
  const { dropped }: IDropped<ICandidate> = await dropUnused(
    checkpoints,
    limit,
    now,
    async (checkpoint: ICandidate): Promise<boolean> =>
      checkpoint.folder !== current && (await drop(checkpoint)),
  );
  function describe({ folder, files, bytes, usedAt }: IStoredRenderCheckpoint): IStoredRenderCheckpoint {
    return { folder, files, bytes, usedAt };
  }
  return {
    dropped: dropped.map(describe),
    former: formerRenderCheckpoints(checkpoints, current, dropped).map(describe),
  };
}

interface ICandidate extends IStoredRenderCheckpoint {
  readonly digest: string;
}

async function listCheckpoints(
  directory: string,
): Promise<readonly ICandidate[]> {
  const found: ICandidate[] = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || !CHECKPOINT_FOLDER.test(entry.name)) continue;
    const folder: string = path.join(directory, entry.name);
    try {
      const manifest: string = path.join(folder, MANIFEST);
      const manifestStat = await fs.lstat(manifest);
      if (!manifestStat.isFile()) continue;
      const text: Buffer = await fs.readFile(manifest);
      const digest = text.subarray(0, 64).toString();
      if (hashBytes(text.subarray(64)) !== digest)
        continue;
      const otherFiles: string[] = (
        await fs.readdir(folder, { withFileTypes: true })
      )
        .filter(
          (file: Dirent): boolean =>
            file.isFile() && CHECKPOINT_FILE.test(file.name),
        )
        .map((file: Dirent): string => file.name);
      let bytes: number = manifestStat.size;
      for (const file of otherFiles)
        bytes += (await fs.lstat(path.join(folder, file))).size;
      found.push({
        folder,
        digest,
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
  digest,
}: ICandidate): Promise<boolean> {
  const lock: string = path.join(folder, ".render-checkpoint");
  let staging: string | undefined;
  let ticket: string | undefined;
  let gone: boolean = false;
  try {
    staging = await fs.mkdtemp(path.join(folder, ".render-"));
    ticket = await reserveRenderOutput(staging, lock, folder);
    const manifest = path.join(folder, MANIFEST);
    const state = await fs.lstat(manifest);
    if (state.isFile() && state.mtimeMs === usedAt) {
      // A new manifest can have the same modification time. Recheck the
      // generation and file set under the lock before removing any part.
      const text = await fs.readFile(manifest);
      if (text.subarray(0, 64).toString() !== digest ||
          hashBytes(text.subarray(64)) !== digest) return false;
      const names = new Set(files);
      for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
        if (entry.name !== MANIFEST && !CHECKPOINT_FILE.test(entry.name)) continue;
        if (!entry.isFile() || !names.delete(entry.name)) return false;
      }
      if (names.size) return false;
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
    try {
      if (ticket !== undefined) await releaseRenderOutput(lock, ticket);
    } finally {
      if (staging !== undefined) await fs.rm(staging, { recursive: true });
    }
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

/** Owned frame, flow, recovery or damaged checkpoint file name beside the manifest. */
const CHECKPOINT_FILE: RegExp =
  /^(?:(?:frame|flow)-(?:0|[1-9]\d*)\.bin|manifest\.recovery|(?:(?:frame|flow)-(?:0|[1-9]\d*)|manifest)\.damaged(?:\.[1-9]\d*)?)$/u;
