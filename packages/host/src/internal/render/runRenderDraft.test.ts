import type { IAutoMovieRenderPreviewProps } from "@automovie/render";
import { AutoMovieRenderCapture } from "@automovie/render";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { test } from "vitest";

import { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import type { IOpenedCaptureHost } from "../capture/IOpenedCaptureHost";
import { closeCaptureHost } from "../capture/closeCaptureHost";
import { openCaptureHost } from "../capture/openCaptureHost";
import { withCaptureProduction } from "../test/capture/withCaptureProduction";

const env = { FFMPEG_PATH: "unused" } as const;

/** Ask for a draft of the first second of a production's film. */
function draft(
  production: { root: string; module: string },
  signal?: AbortSignal,
): Promise<AutoMovieHostRender.IRenderResult> {
  return AutoMovieHostRender.render({
    root: production.root,
    env,
    options: {
      module: production.module, backend: "software", timeout: 120_000, background: "scene",
      props: null, out: "out", checkpoint: null,
      draft: { size: null, fps: null, slowMotion: 1, overlay: false },
      request: {
        ...AutoMovieRenderCapture.parsePlanAddress(""),
        sampling: { kind: "even", from: 0, to: 1, rate: 1 }, views: ["film"],
      },
    },
    ...(signal === undefined ? {} : { signal }),
  });
}

/** An installed Render whose sessions open and whose drafts encode as given. */
function render(
  session: () => Promise<object>,
  renderPreview: (props: Pick<IAutoMovieRenderPreviewProps, "outputPath">) => Promise<object>,
): object {
  return {
    AutoMovieRenderVideo: { DELIVERY_FORMATS: {}, renderPreview },
    AutoMovieRenderDrawSession: { open: session },
  };
}

test("Skip draft only delivery setup and reuse parsed command decisions", async () => {
  const fault = new Error("draft reached browser");
  await withCaptureProduction({
    closed: [],
    newPage: async () => { throw fault; },
    render: render(async () => assert.fail(), async () => assert.fail()),
  }, async (production) => {
    await fs.writeFile(path.join(production.root, "package.json"),
      JSON.stringify({ automovie: { deliveries: false } }));
    await assert.rejects(draft(production), /draft reached browser/u);
  });
});

test("unwinds browser and server if the observer fails after launch", async () => {
  const fault = new Error("observer");
  const browser = new Error("browser");
  const server = new Error("server");
  const closed: string[] = [];
  await withCaptureProduction({
    closed, browser, server, newPage: async () => assert.fail("unexpected page"),
  }, async ({ root, module }) => {
    await assert.rejects(openCaptureHost({
      root, module, backend: "software", env,
      observe(event): void {
        if (event.type === "acknowledged" && event.stage === "chromium-launch") throw fault;
      },
    }), (error: unknown) => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.cause, fault);
      assert.deepEqual(error.errors, [fault, browser, server]);
      return true;
    });
    assert.deepEqual(closed, ["browser", "server"]);
  });
});

test("an interruption closes the browser at once, and the host then closes only its server", async () => {
  const controller = new AbortController();
  const closed: string[] = [];
  await withCaptureProduction({
    closed, newPage: async () => assert.fail("unexpected page"),
  }, async ({ root, module }) => {
    const host: IOpenedCaptureHost = await openCaptureHost({
      root, module, backend: "software", env, signal: controller.signal,
    });
    assert.deepEqual(closed, []);
    controller.abort();
    assert.deepEqual(closed, ["browser"]);
    await closeCaptureHost(host);
    assert.deepEqual(closed, ["browser", "server"]);
  });
});

for (const opened of [false, true])
  test(`releases the draft host on failure ${opened ? "after" : "before"} session acquisition`, async () => {
    const fault = new Error(opened ? "subject" : "page");
    const session = new Error("session");
    const browser = new Error("browser");
    const server = new Error("server");
    const closed: string[] = [];
    await withCaptureProduction({
      closed, browser, server,
      newPage: async () => {
        if (!opened) throw fault;
        return { close: async () => { closed.push("page"); } };
      },
      render: render(async () => ({
        get subject(): never { throw fault; },
        close: async () => { closed.push("session"); throw session; },
      }), async () => assert.fail("unexpected encoding")),
    }, async (production) => {
      await assert.rejects(draft(production), (error: unknown) => {
        assert.ok(error instanceof AggregateError);
        assert.equal(error.cause, fault);
        const hostFailure = error.errors.at(-1);
        assert.ok(hostFailure instanceof AggregateError);
        assert.equal(hostFailure.cause, browser);
        assert.deepEqual(hostFailure.errors, [browser, server]);
        assert.deepEqual(error.errors, opened ? [fault, session, hostFailure] : [fault, hostFailure]);
        return true;
      });
      assert.deepEqual(closed, opened ? ["session", "browser", "server"] : ["browser", "server"]);
    });
  });

test("an interruption after the encoding keeps the former draft and leaves nothing else", async () => {
  const controller = new AbortController();
  const reason = new Error("Interrupted by SIGINT.");
  const closed: string[] = [];
  await withCaptureProduction({
    closed,
    newPage: async () => ({ close: async () => { closed.push("page"); } }),
    render: render(async () => ({
      subject: { name: "rain", width: 2, height: 2, fps: 1, durationSeconds: 1 },
      backend: "fixture",
      close: async () => { closed.push("session"); },
    }), async ({ outputPath }) => {
      await fs.writeFile(outputPath, "new draft");
      controller.abort(reason);
      return { success: true, value: { frames: [] } };
    }),
  }, async (production) => {
    const out: string = path.join(production.root, "out");
    await fs.mkdir(out);
    await fs.writeFile(path.join(out, "draft.mp4"), "former draft");
    await assert.rejects(
      draft(production, controller.signal),
      (error: unknown): boolean => error === reason,
    );
    assert.deepEqual(await fs.readdir(out), ["draft.mp4"]);
    assert.equal(await fs.readFile(path.join(out, "draft.mp4"), "utf8"), "former draft");
    assert.deepEqual(closed, ["browser", "session", "server"]);
  });
});
