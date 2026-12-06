import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { runReviewCommand } from "./runReviewCommand";

/** The production's Render reads `key=value` arguments. */
const RENDER: string = `
module.exports = {
  AutoMovieRenderCapture: { readArguments: (args) => new Map(args.map((arg) => arg.split("="))) },
};
`;

/*
 * The production's Playwright is an in-memory Chromium. Its controls are
 * ready at once, its readout shows a fixed time, and pressing Play raises one
 * page error when the page address asks for it. The video is named after the
 * recording folder.
 */
const PLAYWRIGHT: string = `
module.exports = {
  chromium: {
    launch: async () => ({
      newContext: async (options) => {
        const listeners = [];
        let url = "";
        const locator = {
          first: () => locator,
          waitFor: async () => {},
          click: async () => { if (url.includes("fail")) for (const listener of listeners) listener(new Error("play failed")); },
          innerText: async () => "0.00 / 1.00 s",
        };
        const page = {
          on: (_event, listener) => { listeners.push(listener); },
          goto: async (address) => { url = address; },
          getByRole: () => locator,
          locator: () => locator,
          waitForTimeout: async () => {},
          video: () => ({ path: async () => options.recordVideo.dir + "/take.webm" }),
        };
        return { newPage: async () => page, close: async () => {} };
      },
      close: async () => {},
    }),
  },
};
`;

interface IPlayback {
  video: string;
  readings: { elapsedSeconds: number; text: string }[];
  errors: string[];
}

/** Run the command with standard output and error captured. */
async function review(root: string, args: string[]): Promise<{ status: number; output: string }> {
  const written: string[] = [];
  const write = process.stdout.write;
  const error = console.error;
  process.stdout.write = ((text: string): boolean => {
    written.push(text);
    return true;
  }) as typeof process.stdout.write;
  console.error = (): void => {};
  try {
    const status: number = await runReviewCommand({ root, args, env: {} });
    return { status, output: written.join("") };
  } finally {
    process.stdout.write = write;
    console.error = error;
  }
}

describe("runReviewCommand", () => {
  test("records Inspector playback into the default folder, keeps its readings and prints the video", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const { status, output } = await review(root, ["url=http://127.0.0.1:5174/", "seconds=0.02"]);
      const out: string = path.join(root, "media", "automovie", "review");
      const playback: IPlayback = JSON.parse(await fs.readFile(path.join(out, "playback.json"), "utf8"));
      assert.equal(status, 0);
      assert.equal(playback.video, `${out}/take.webm`);
      assert.deepEqual(playback.errors, []);
      assert.ok(playback.readings.length > 0);
      assert.ok(playback.readings.every(({ text }) => text === "0.00 / 1.00 s"));
      assert.equal(output, `review: ${out}/take.webm\n0 page errors\n`);
    });
  });

  test("fails with the page's script errors counted, into the given folder", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const { status, output } = await review(root, ["url=http://127.0.0.1:5174/?fail", "seconds=0.02", "out=shots"]);
      const out: string = path.join(root, "shots");
      const playback: IPlayback = JSON.parse(await fs.readFile(path.join(out, "playback.json"), "utf8"));
      assert.equal(status, 1);
      assert.deepEqual(playback.errors, ["play failed"]);
      assert.equal(output, `review: ${out}/take.webm\n1 page errors\n`);
    });
  });

  test("refuses an Inspector recording without its address before launching a browser", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await assert.rejects(runReviewCommand({ root, args: ["seconds=1"], env: {} }), {
        message: "Review needs --url <inspector address> and --seconds <s>, or --file / --mark",
      });
      await assert.rejects(fs.access(path.join(root, "media")), { code: "ENOENT" });
    });
  });
});

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-review-")));
  try {
    await fs.writeFile(path.join(root, "package.json"), '{"name":"film"}');
    for (const [name, text] of [
      ["@automovie/render", RENDER],
      ["playwright-core", PLAYWRIGHT],
    ] as const) {
      const folder: string = path.join(root, "node_modules", ...name.split("/"));
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(path.join(folder, "package.json"), JSON.stringify({ name, main: "index.js" }));
      await fs.writeFile(path.join(folder, "index.js"), text);
    }
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
