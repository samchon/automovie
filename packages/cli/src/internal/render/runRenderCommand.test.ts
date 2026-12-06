import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { runRenderCommand } from "./runRenderCommand";

/*
 * The production's Render reads `key=value` arguments, reads `passes` as a
 * comma list and admits any control pass. These cases end before a host
 * opens, so they observe the command's own admission order.
 */
const RENDER: string = `
module.exports = {
  AutoMovieRenderCapture: {
    readArguments: (args) => new Map(args.map((arg) => arg.split("="))),
    parsePlanRequest: (values) => ({
      subject: values.get("subject") ?? null,
      passes: values.has("passes") ? values.get("passes").split(",") : [],
    }),
  },
  AutoMovieRenderDraw: { admitControlPasses: (passes) => [...passes] },
};
`;

describe("runRenderCommand", () => {
  test("refuses request keys other than the subject and its passes", async () => {
    await withProduction(async (root: string): Promise<void> => {
      for (const key of ["at", "views"])
        await assert.rejects(runRenderCommand({ root, args: ["module=src/film.ts", `${key}=1`], env: {} }), {
          message: `Render draws a subject's whole clock through its own camera; the request key --${key} does not apply, only --subject and --passes`,
        });
    });
  });

  test("refuses guide passes on a transparent render", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await assert.rejects(
        runRenderCommand({
          root,
          args: ["module=src/film.ts", "background=transparent", "passes=depth"],
          env: {},
        }),
        {
          message:
            "Render --background transparent draws the beauty layer alone; guide passes keep their own black background, so --passes does not apply",
        },
      );
    });
  });

  test("reads the props file before resolving FFmpeg, and FFmpeg before opening a host", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await assert.rejects(
        runRenderCommand({ root, args: ["module=src/film.ts", "props=absent.json"], env: {} }),
        { code: "ENOENT", path: path.join(root, "absent.json") },
      );
      await fs.writeFile(path.join(root, "case.json"), "{}");
      // No FFMPEG_PATH and no installed ffmpeg-static: the loader names the package.
      await assert.rejects(runRenderCommand({ root, args: ["module=src/film.ts", "props=case.json"], env: {} }), {
        message: `ffmpeg-static is not installed in ${root}. Add it to the production's dependencies.`,
      });
    });
  });
});

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-render-")));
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
