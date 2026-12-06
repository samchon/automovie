import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { captureReviewPick } from "./captureReviewPick";

/*
 * The production's Render reads `key=value` arguments and plans review frames
 * as an echo of the query. A review-rate request prints its plan and records
 * no capture, so it stands for a capture that drew no cell.
 */
const RENDER: string = `
module.exports = {
  AutoMovieRenderCapture: {
    readArguments: (args) => new Map(args.map((arg) => arg.split("="))),
    parsePlanRequest: (values) => ({ round: null, subject: values.get("subject") ?? null }),
    planReviewFrames: (query) => ({ frames: query.frames }),
  },
};
`;

describe("captureReviewPick", () => {
  test("refuses a capture that wrote no record and keeps its printed summary as the reason", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const capture = captureReviewPick(root, {});
      const written: string[] = [];
      const write = process.stdout.write;
      process.stdout.write = ((text: string): boolean => {
        written.push(text);
        return true;
      }) as typeof process.stdout.write;
      try {
        await assert.rejects(capture(["review-rate=24", "review-frames=0:2"]), {
          message: `The picked cell was not drawn.\n${JSON.stringify({ frames: [0, 2] })}\n`,
        });
      } finally {
        process.stdout.write = write;
      }
      // The summary goes into the reason, not to standard output.
      assert.deepEqual(written, []);
    });
  });

  test("passes a capture's own refusal through", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await assert.rejects(captureReviewPick(root, { FFMPEG_PATH: "ffmpeg" })(["file=absent.mp4"]), { code: "ENOENT" });
    });
  });
});

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-pick-")));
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
