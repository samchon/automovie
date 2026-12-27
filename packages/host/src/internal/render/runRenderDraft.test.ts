import { AutoMovieRenderCapture } from "@automovie/render";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { openCaptureHost } from "../capture/openCaptureHost";

const driver = vi.hoisted(() => ({
  page: vi.fn(),
  session: vi.fn(),
  closeBrowser: vi.fn(),
  closeServer: vi.fn(),
}));

// The production's modules and the server are the two process boundaries.
vi.mock("../production/imports/loadProductionDependency", () => ({
  loadProductionDependency(_root: string, name: string) {
    if (name === "vite") return {};
    if (name === "playwright-core") return {
      chromium: { launch: async () => ({
        version: () => "123",
        newPage: driver.page,
        close: driver.closeBrowser,
      }) },
    };
    assert.equal(name, "@automovie/render");
    return {
      AutoMovieRenderVideo: { DELIVERY_FORMATS: {}, renderPreview: () => assert.fail("unexpected encoding") },
      AutoMovieRenderDrawSession: { open: driver.session },
    };
  },
}));
vi.mock("../page/serveProductionDrawPage", () => ({
  serveProductionDrawPage: async () => ({ url: "about:blank", close: driver.closeServer }),
}));

const host = { root: process.cwd(), module: "shot.ts", backend: "software", env: { FFMPEG_PATH: "unused" } } as const;

test("unwinds browser and server if the observer fails after launch", async () => {
  const fault = new Error("observer");
  const browser = new Error("browser");
  const server = new Error("server");
  const closed: string[] = [];
  driver.closeBrowser.mockImplementationOnce(async () => { closed.push("browser"); throw browser; });
  driver.closeServer.mockImplementationOnce(async () => { closed.push("server"); throw server; });
  await assert.rejects(openCaptureHost({
    ...host,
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

for (const opened of [false, true])
  test(`releases the draft host on failure ${opened ? "after" : "before"} session acquisition`, async () => {
    const fault = new Error(opened ? "subject" : "page");
    const session = new Error("session");
    const browser = new Error("browser");
    const server = new Error("server");
    const closed: string[] = [];
    driver.page.mockImplementationOnce(async () => {
      if (!opened) throw fault;
      return { close: async () => { closed.push("page"); } };
    });
    if (opened)
      driver.session.mockResolvedValueOnce({
        get subject(): never { throw fault; },
        close: async () => { closed.push("session"); throw session; },
      });
    driver.closeBrowser.mockImplementationOnce(async () => { closed.push("browser"); throw browser; });
    driver.closeServer.mockImplementationOnce(async () => { closed.push("server"); throw server; });
    await assert.rejects(AutoMovieHostRender.render({
      root: host.root, env: host.env,
      options: {
        module: host.module, backend: host.backend, timeout: 120_000, background: "scene",
        props: null, out: null, checkpoint: null,
        draft: { size: null, fps: null, slowMotion: 1, overlay: false },
        request: {
          ...AutoMovieRenderCapture.parsePlanAddress(""),
          sampling: { kind: "even", from: 0, to: 1, rate: 1 }, views: ["film"],
        },
      },
    }), (error: unknown) => {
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
