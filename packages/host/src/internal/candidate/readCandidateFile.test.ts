import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { createRenderReport } from "../test/render/createRenderReport";
import { readCandidateFile } from "./readCandidateFile";

describe("readCandidateFile", () => {
  /** SHA-256 of the three bytes "abc" (FIPS 180-2, appendix B.1). */
  const ABC: string =
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

  async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-candidate-file-"),
    );
    try {
      await fs.mkdir(path.join(root, "media"));
      await fs.writeFile(path.join(root, "media", "film.mp4"), "abc");
      await run(root);
    } finally {
      await fs.rm(root, { recursive: true });
    }
  }

  async function report(
    root: string,
    fields: Readonly<Record<string, unknown>>,
  ): Promise<void> {
    await fs.writeFile(
      path.join(root, "media", "render-report.json"),
      JSON.stringify(
        createRenderReport({
          subject: "subject-from-report",
          revision: "recorded-revision",
          source: { file: "film.mp4", sha256: ABC },
          ...fields,
        }),
      ),
    );
  }

  test("hashes a named file under the output's name without a revision", async () => {
    await withRoot(async (root: string): Promise<void> => {
      assert.deepEqual(
        await readCandidateFile(root, "first", {
          type: "file",
          file: "media/film.mp4",
        }),
        { subject: "first", file: "media/film.mp4", sha256: ABC, revision: null },
      );
    });
  });

  test("takes subject, revision and the verified video beside a published report", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await report(root, {});
      assert.deepEqual(
        await readCandidateFile(root, "first", {
          type: "report",
          report: "media/render-report.json",
        }),
        {
          subject: "subject-from-report",
          file: "media/film.mp4",
          sha256: ABC,
          revision: "recorded-revision",
        },
      );
    });
  });

  test("refuses an unpublished report, a video elsewhere, a changed video and a path outside the production", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const source = {
        type: "report",
        report: "media/render-report.json",
      } as const;
      const cases: readonly [Readonly<Record<string, unknown>>, RegExp][] = [
        [{ status: "blocked", video: null }, /describes a blocked render, not a presented file/u],
        [{ video: "../media/film.mp4" }, /render-report\.json is damaged at video/u],
        [{ source: { file: "film.mp4", sha256: "0".repeat(64) } }, /media\/film\.mp4 differs from the SHA-256/u],
      ];
      for (const [fields, reason] of cases) {
        await report(root, fields);
        await assert.rejects(readCandidateFile(root, "first", source), reason);
      }
      for (const file of ["../film.mp4", "."])
        await assert.rejects(
          readCandidateFile(root, "first", { type: "file", file }),
          /is outside the production/u,
        );
    });
  });
});
