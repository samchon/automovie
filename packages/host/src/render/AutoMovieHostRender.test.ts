import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, test, vi } from "vitest";

const state = vi.hoisted(() => ({
  closeError: null as Error | null,
  renderResult: null as unknown,
  renderError: null as Error | null,
  closed: 0,
}));

vi.mock("../internal/production/imports/loadProductionDependency", () => ({
  loadProductionDependency: () => ({
    AutoMovieRenderVideo: {
      DELIVERY_FORMATS: {
        film: {
          folder: "film",
          suffix: ".mp4",
          background: "scene",
          audio: "required",
          encoding: { target: "film" },
          checks: [],
        },
      },
      renderPreview: vi.fn(),
    },
  }),
}));

vi.mock("../internal/ffmpeg/resolveFfmpeg", () => ({
  resolveFfmpeg: () => "ffmpeg",
}));

vi.mock("../internal/production/imports/createCaptureSdkReader", () => ({
  createCaptureSdkReader: () => async () => "sdk-fingerprint",
}));

vi.mock("../internal/capture/openCaptureHost", () => ({
  openCaptureHost: async () => ({
    backend: "fixture",
    root: "",
    timeout: 1000,
    browser: {},
    page: {},
    render: {},
  }),
}));

vi.mock("../internal/capture/openCaptureSession", () => ({
  openCaptureSession: async () => ({
    backend: "fixture",
    subject: { name: "scene" },
    close: async () => {},
  }),
}));

vi.mock("../internal/capture/closeCaptureHost", () => ({
  closeCaptureHost: async () => {
    state.closed++;
    if (state.closeError !== null) throw state.closeError;
  },
}));

vi.mock("../internal/render/renderVideoImplementation", () => ({
  renderVideoImplementation: async (input: {
    host: { session: (props: unknown) => Promise<unknown> };
  }) => {
    await input.host.session({ subject: null, props: null });
    if (state.renderError !== null) throw state.renderError;
    return state.renderResult;
  },
}));

import { AutoMovieHostRender } from "./AutoMovieHostRender";

const RENDER_REQUEST: IAutoMovieCapturePlanRequest = {
  subject: "scene",
  sampling: { kind: "at", seconds: [0] },
  events: [],
  window: 0,
  threshold: 10,
  views: ["film"],
  passes: ["beauty"],
  sweep: null,
  margin: 0,
  budget: { longest: 1024, pixels: 1024 * 1024, smallest: 64, reduction: "area" },
  round: null,
  compare: null,
  tolerance: 0,
  inspection: {
    parts: [],
    hide: [],
    shade: "beauty",
    settings: {},
    surface: true,
    marks: [],
    sliver: null,
    section: null,
    layers: [],
    xray: false,
    stroke: 1,
    label: [],
    color: [],
    trail: [],
    reach: 1,
    ticks: 4,
    grid: null,
    underlay: null,
    pick: [],
  },
};

describe("AutoMovieHostRender.render host close handling", () => {
  afterEach(() => {
    state.closeError = null;
    state.renderResult = null;
    state.renderError = null;
    state.closed = 0;
  });

  test("keeps the published video result and attaches a cleanup warning when host close fails", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-render-prod-close-"),
    );
    try {
      const closeError: Error = new Error("Chromium close timed out");
      state.closeError = closeError;
      state.renderResult = {
        success: true,
        value: {
          video: path.join(root, "film.mp4"),
          report: path.join(root, "render-report.json"),
          frames: 4,
          controls: null,
          backend: "fixture",
        },
      };
      const outcome = await AutoMovieHostRender.render({
        root,
        env: {},
        options: {
          module: "src/index.ts",
          request: RENDER_REQUEST,
          props: null,
          out: "out",
          backend: "gpu",
          background: "scene",
          timeout: 1000,
          checkpoint: null,
          delivery: "film",
        },
      });
      assert.equal(state.closed, 1);
      assert.equal(outcome.type, "video");
      assert.equal(outcome.result.success, true);
      assert.equal(outcome.result.value.video, path.join(root, "film.mp4"));
      assert.equal(outcome.result.warnings?.length, 1);
      assert.equal(outcome.result.warnings?.[0]?.kind, "cleanup");
      assert.equal(outcome.result.warnings?.[0]?.path, "delivery.host.close");
      assert.equal(outcome.result.warnings?.[0]?.value, closeError);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  test("preserves render failure as cause when both render and host close fail", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-render-prod-both-fail-"),
    );
    try {
      const renderError: Error = new Error("Render crashed");
      const closeError: Error = new Error("Chromium close failed");
      state.renderError = renderError;
      state.closeError = closeError;
      let rejected: unknown;
      try {
        await AutoMovieHostRender.render({
          root,
          env: {},
          options: {
            module: "src/index.ts",
            request: RENDER_REQUEST,
            props: null,
            out: "out",
            backend: "gpu",
            background: "scene",
            timeout: 1000,
            checkpoint: null,
            delivery: "film",
          },
        });
      } catch (error) {
        rejected = error;
      }
      assert.equal(state.closed, 1);
      assert.ok(rejected instanceof AggregateError);
      assert.equal(rejected.cause, renderError);
      assert.deepEqual(rejected.errors, [renderError, closeError]);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});
