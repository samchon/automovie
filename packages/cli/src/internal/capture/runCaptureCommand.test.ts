import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { runCaptureCommand } from "./runCaptureCommand";

/*
 * The production's Render is a stub that reads `key=value` arguments, keeps
 * the request's round and subject, and echoes the review query it plans, so
 * these cases observe the command's own routing and admission only.
 */
const RENDER: string = `
const AutoMovieRenderCapture = {
  readArguments: (args) => new Map(args.map((arg) => arg.split("="))),
  parsePlanRequest: (values) => ({
    round: values.get("round") ?? null,
    subject: values.get("subject") ?? null,
  }),
  planReviewFrames: (query) => ({ planned: query }),
};
module.exports = { AutoMovieRenderCapture };
`;

describe("runCaptureCommand", () => {
  test("prints a review plan to the caller's sink and opens nothing", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const written: string[] = [];
      const status: number = await runCaptureCommand({
        root,
        args: ["review-rate=24", "review-frames=0:48", "decisive=3:5"],
        env: {},
        write: (text: string): void => {
          written.push(text);
        },
      });
      assert.equal(status, 0);
      assert.deepEqual(written, [
        JSON.stringify({ planned: { frameRate: [24, 1], frames: [0, 48], decisive: [[3, 5]] } }) + "\n",
      ]);
      assert.deepEqual(await fs.readdir(root), ["node_modules", "package.json"]);
    });
  });

  test("refuses a configured --out whose record is not the declared one before reading the video", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const declared: string = path.join(root, "declared", "record.json");
      await assert.rejects(
        runCaptureCommand({
          root,
          args: ["file=clip.mp4", "out=shots", "round=r1"],
          env: { FFMPEG_PATH: "ffmpeg" },
          expectedRecord: declared,
        }),
        {
          message: `The configured capture would write ${path.join(root, "shots", "rounds", "r1", "record.json")}. The check declares ${declared}.`,
        },
      );
    });
  });

  test("names the default folder by the request subject, else by the video's name", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const declared: string = path.join(root, "declared", "record.json");
      for (const [args, folder] of [
        [["file=media/clip.mp4"], "clip"],
        [["file=media/clip.mp4", "subject=hero"], "hero"],
      ] as const)
        await assert.rejects(
          runCaptureCommand({ root, args: [...args], env: { FFMPEG_PATH: "ffmpeg" }, expectedRecord: declared }),
          {
            message: `The configured capture would write ${path.join(root, "media", "capture", folder, "record.json")}. The check declares ${declared}.`,
          },
        );
    });
  });

  test("admits the declared record and goes on to read the video", async () => {
    await withProduction(async (root: string): Promise<void> => {
      // The video is absent, so the command fails at its first read, past admission.
      await assert.rejects(
        runCaptureCommand({
          root,
          args: ["file=clip.mp4", "round=r1"],
          env: { FFMPEG_PATH: "ffmpeg" },
          expectedRecord: path.join(root, "media", "capture", "clip", "rounds", "r1", "record.json"),
        }),
        { code: "ENOENT" },
      );
    });
  });
});

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-capture-")));
  try {
    await fs.writeFile(path.join(root, "package.json"), '{"name":"film"}');
    const render: string = path.join(root, "node_modules", "@automovie", "render");
    await fs.mkdir(render, { recursive: true });
    await fs.writeFile(path.join(render, "package.json"), '{"name":"@automovie/render","main":"index.js"}');
    await fs.writeFile(path.join(render, "index.js"), RENDER);
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
