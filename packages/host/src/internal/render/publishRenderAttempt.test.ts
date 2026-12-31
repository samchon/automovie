import type { IPublicationGuard } from "../publication/IPublicationGuard";
import { preparePublicationGuard } from "../publication/preparePublicationGuard";
import type { IPublishRenderAttemptPaths } from "./IPublishRenderAttemptPaths";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { publishRenderAttempt } from "./publishRenderAttempt";

describe("publishRenderAttempt", () => {
  test("installs the film and its report, leaving the former film in staging", async () => {
    await withPaths(async (paths: Paths): Promise<void> => {
      await fs.writeFile(paths.video, "former film");
      await fs.writeFile(paths.report, "former report");
      await publishRenderAttempt(paths);
      assert.equal(await fs.readFile(paths.video, "utf8"), "new film");
      assert.equal(await fs.readFile(paths.report, "utf8"), "new report");
      assert.equal(await fs.readFile(paths.previous, "utf8"), "former film");
    });
  });

  test("restores the former film when the report cannot be installed", async () => {
    await withPaths(async (paths: Paths): Promise<void> => {
      await fs.writeFile(paths.video, "former film");
      // A directory in the report's place refuses the report's rename.
      await fs.mkdir(path.join(paths.report, "occupied"), { recursive: true });
      await assert.rejects(publishRenderAttempt(paths));
      assert.equal(await fs.readFile(paths.video, "utf8"), "former film");
      await assert.rejects(fs.access(paths.previous));
    });
  });

  test("removes the new film when there was no former one to restore", async () => {
    await withPaths(async (paths: Paths): Promise<void> => {
      await fs.mkdir(path.join(paths.report, "occupied"), { recursive: true });
      await assert.rejects(publishRenderAttempt(paths));
      await assert.rejects(fs.access(paths.video));
    });
  });

  test("returns the former control folder when the report cannot be installed", async () => {
    await withPaths(async (paths: Paths): Promise<void> => {
      const controls = {
        candidate: path.join(paths.staging, "controls"),
        installed: path.join(paths.out, "controls"),
        previous: path.join(paths.staging, "controls-previous"),
      };
      await fs.mkdir(controls.candidate);
      await fs.writeFile(path.join(controls.candidate, "record.json"), "new");
      await fs.mkdir(controls.installed);
      await fs.writeFile(
        path.join(controls.installed, "record.json"),
        "former",
      );
      await fs.mkdir(path.join(paths.report, "occupied"), { recursive: true });
      await assert.rejects(publishRenderAttempt({ ...paths, controls }));
      assert.equal(
        await fs.readFile(path.join(controls.installed, "record.json"), "utf8"),
        "former",
      );
    });
  });

  test("observes cancellation during the last publication check before any rename", async () => {
    await withPaths(async (paths) => {
      await fs.writeFile(paths.video, "former film");
      const guard = await preparePublicationGuard({
        parent: paths.out, targets: [paths.video, paths.candidate],
      });
      const controller = new AbortController();
      const failure = new Error("stopped during the final check");
      const pending = publishRenderAttempt(paths, [], guard, controller.signal);
      controller.abort(failure);
      await assert.rejects(pending, (error: unknown) => error === failure);
      assert.equal(await fs.readFile(paths.video, "utf8"), "former film");
      assert.equal(await fs.readFile(paths.candidate, "utf8"), "new film");
    });
  });

  test("refuses publication when the destination changed since staging", async () => {
    await withPaths(async (paths: Paths): Promise<void> => {
      await fs.writeFile(paths.video, "former film");
      const guard: IPublicationGuard = await preparePublicationGuard({
        parent: paths.out,
        targets: [paths.video, paths.report],
      });
      await fs.writeFile(paths.video, "competing film");
      await assert.rejects(
        publishRenderAttempt(paths, [], guard),
        /changed since staging/u,
      );
      assert.equal(await fs.readFile(paths.video, "utf8"), "competing film");
    });
  });
});

type Paths = IPublishRenderAttemptPaths & { out: string; staging: string };

async function withPaths(run: (paths: Paths) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(
    path.join(os.tmpdir(), "automovie-publish-"),
  );
  try {
    const out: string = path.join(root, "out");
    const staging: string = path.join(out, ".render-attempt");
    await fs.mkdir(staging, { recursive: true });
    const paths: Paths = {
      out,
      staging,
      candidate: path.join(staging, "film.mp4"),
      video: path.join(out, "film.mp4"),
      pendingReport: path.join(staging, "render-report.json"),
      report: path.join(out, "render-report.json"),
      previous: path.join(staging, "previous.mp4"),
    };
    await fs.writeFile(paths.candidate, "new film");
    await fs.writeFile(paths.pendingReport, "new report");
    await run(paths);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
