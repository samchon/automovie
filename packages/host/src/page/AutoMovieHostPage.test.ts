import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import { HUMAN_SKIN_PRODUCER } from "../internal/page/HUMAN_SKIN_PRODUCER";
import { resolvePageArchive } from "../internal/page/resolvePageArchive";
import { readProductionSdkIdentity } from "../internal/production/imports/readProductionSdkIdentity";
import { AutoMovieHostPage } from "./AutoMovieHostPage";

test("skinArchiveLocator matches resolvePageArchive for the production root", async (): Promise<void> => {
  const root: string = await mkdtemp(path.join(tmpdir(), "automovie-skin-locator-"));
  try {
    await writeFile(
      path.join(root, "package.json"),
      JSON.stringify({ name: "skin-locator-test", private: true }),
      "utf8",
    );
    const locate = await AutoMovieHostPage.skinArchiveLocator(root);
    const sdkIdentity: string = await readProductionSdkIdentity(root, "process");
    const version: string = "v1";
    const hash: string = "a".repeat(64);
    assert.equal(
      locate(version, hash),
      resolvePageArchive(root, HUMAN_SKIN_PRODUCER, version, hash, sdkIdentity).file,
    );
    assert.throws((): string => locate("invalid", hash), /Expected an archive version/u);
    const cloth = await AutoMovieHostPage.archiveLocator(root, "cloth");
    assert.notEqual(cloth(version, hash), locate(version, hash));
    await assert.rejects(
      AutoMovieHostPage.archiveLocator(root, "../cloth"),
      /lower-case words/u,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
