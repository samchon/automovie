import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, test, vi } from "vitest";

import { AutoMovieHostCapture } from "./AutoMovieHostCapture";
import { AutoMovieHostCaptureSession } from "./AutoMovieHostCaptureSession";
import { capturePreparedSession } from "../internal/capture/capturePreparedSession";

const AT_REQUEST: IAutoMovieCapturePlanRequest = {
  subject: null,
  sampling: { kind: "at", seconds: [0] },
  events: [],
  window: 0,
  threshold: 10,
  views: ["film"],
  passes: ["beauty"],
  sweep: null,
  margin: 0,
  budget: { longest: 1024, pixels: 1024 * 1024, smallest: 64, reduction: "area" },
  round: "1",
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

const MOVEMENT_REQUEST: IAutoMovieCapturePlanRequest = {
  ...AT_REQUEST,
  sampling: { kind: "movement", from: 0, to: null, share: 0.05 },
};

describe("AutoMovieHostCapture.capture resource release", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("closes the opened capture host when sealWorldRoot fails", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-capture-seal-fail-"),
    );
    try {
      let closed: number = 0;
      vi.spyOn(AutoMovieHostCaptureSession, "open").mockResolvedValue({
        backend: "fixture",
        capture: async () => {
          throw new Error("should not reach capture when sealWorldRoot fails");
        },
        close: async (): Promise<void> => {
          closed++;
        },
      } as unknown as AutoMovieHostCaptureSession);

      // Missing module file makes sealWorldRoot reject immediately after open().
      await assert.rejects(
        AutoMovieHostCapture.capture({
          root,
          env: {},
          request: AT_REQUEST,
          source: {
            type: "draw",
            module: "src/does-not-exist.ts",
            worldRoot: { role: "hero", path: "hero/root", frame: "world" },
          },
        }),
        { code: "ENOENT" },
      );
      assert.equal(closed, 1);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  test("preserves both capture failure and host close failure with capture failure as cause", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-capture-close-fail-"),
    );
    try {
      const closeError: Error = new Error("browser close failed");
      vi.spyOn(AutoMovieHostCaptureSession, "open").mockResolvedValue({
        backend: "fixture",
        capture: async () => {
          throw new Error("unreachable");
        },
        close: async (): Promise<void> => {
          throw closeError;
        },
      } as unknown as AutoMovieHostCaptureSession);

      let rejected: unknown;
      try {
        await AutoMovieHostCapture.capture({
          root,
          env: {},
          request: AT_REQUEST,
          source: {
            type: "draw",
            module: "src/does-not-exist.ts",
            worldRoot: { role: "hero", path: "hero/root", frame: "world" },
          },
        });
      } catch (error) {
        rejected = error;
      }
      assert.ok(rejected instanceof AggregateError);
      assert.equal(rejected.errors.length, 2);
      assert.equal(rejected.cause, rejected.errors[0]);
      assert.equal(rejected.errors[1], closeError);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  test("preserves primary session failure when session.close also throws", async () => {
    const moveError: Error = new Error("movement probe failed");
    const closeError: Error = new Error("page close failed");
    let rejected: unknown;
    try {
      await capturePreparedSession(
        {
          root: os.tmpdir(),
          render: {} as never,
          observe: undefined,
        },
        {
          subject: {
            name: "scene",
            durationSeconds: 1,
            fps: 24,
            width: 64,
            height: 64,
            views: [],
            marks: [],
            drawables: [],
          },
          movement: async () => {
            throw moveError;
          },
          drawing: async () => {
            throw new Error("unreachable");
          },
          close: async () => {
            throw closeError;
          },
        },
        {
          request: MOVEMENT_REQUEST,
          props: null,
        },
      );
    } catch (error) {
      rejected = error;
    }
    assert.ok(rejected instanceof AggregateError);
    assert.equal(rejected.cause, moveError);
    assert.deepEqual(rejected.errors, [moveError, closeError]);
  });
});
