import assert from "node:assert/strict";
import type { IAutoMovieExportFile } from "@automovie/interface";
import { type Document, WebIO } from "@gltf-transform/core";

import type { IPlaybackTimeline } from "./IPlaybackTimeline";
import { checkGltfFiles } from "./checkGltfFiles";

/**
 * Open each shot of a production file set as an independent glTF import.
 *
 * Every shot is validated and read only from the files under its own folder,
 * so a resource resolved through another shot or the manifest fails.
 */
export async function readProductionShots(
  files: readonly IAutoMovieExportFile[],
): Promise<[IPlaybackTimeline, Document[]]> {
  const manifest: IAutoMovieExportFile = files.at(-1)!;
  assert.equal(manifest.name, "timeline.json");
  const timeline: IPlaybackTimeline = JSON.parse(new TextDecoder().decode(manifest.bytes));
  const documents: Document[] = [];
  for (const shot of timeline.shots) {
    const folder: string = shot.asset.slice(0, shot.asset.lastIndexOf("/") + 1);
    const local: IAutoMovieExportFile[] = files
      .filter((file: IAutoMovieExportFile): boolean => file.name.startsWith(folder))
      .map((file: IAutoMovieExportFile): IAutoMovieExportFile => ({ ...file, name: file.name.slice(folder.length) }));
    assert.equal(local[0]!.name, shot.asset.slice(folder.length));
    await checkGltfFiles(local);
    const io: WebIO = new WebIO();
    documents.push(shot.asset.endsWith(".glb") ? await io.readBinary(local[0]!.bytes) : await io.readJSON({
      json: JSON.parse(new TextDecoder().decode(local[0]!.bytes)),
      resources: Object.fromEntries(local.slice(1).map((file: IAutoMovieExportFile): [string, Uint8Array<ArrayBuffer>] =>
        [file.name, file.bytes])),
    }));
  }
  return [timeline, documents];
}
