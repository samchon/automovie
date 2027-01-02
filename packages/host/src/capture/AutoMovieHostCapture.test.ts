import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderCaptureFolder,
} from "@automovie/render";
import assert from "node:assert/strict";
import fsDefault, * as fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { capturePreparedSession } from "../internal/capture/capturePreparedSession";
import { captureRecordPath } from "../internal/capture/captureRecordPath";
import { withCaptureProduction } from "../internal/test/capture/withCaptureProduction";
import { AutoMovieHostCapture } from "./AutoMovieHostCapture";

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
  /** A draw whose props file is absent, so that sealing its world root rejects right after the host opened. */
  function unsealable(production: { root: string; module: string }): AutoMovieHostCapture.IInput {
    return {
      root: production.root,
      env: {},
      request: AT_REQUEST,
      source: {
        type: "draw",
        module: production.module,
        props: "does-not-exist.json",
        worldRoot: { role: "hero", path: "hero/root", frame: "world" },
      },
    };
  }
  const newPage = async (): Promise<never> =>
    assert.fail("should not reach capture when sealWorldRoot fails");

  test("closes the opened capture host when sealWorldRoot fails", async () => {
    const closed: string[] = [];
    await withCaptureProduction({ closed, newPage }, async (production) => {
      await assert.rejects(
        AutoMovieHostCapture.capture(unsealable(production)),
        { code: "ENOENT" },
      );
      assert.deepEqual(closed, ["browser", "server"]);
    });
  });

  test("preserves both capture failure and host close failure with capture failure as cause", async () => {
    const closeError: Error = new Error("browser close failed");
    const closed: string[] = [];
    await withCaptureProduction(
      { closed, newPage, browser: closeError },
      async (production) => {
        let rejected: unknown;
        try {
          await AutoMovieHostCapture.capture(unsealable(production));
        } catch (error) {
          rejected = error;
        }
        assert.ok(rejected instanceof AggregateError);
        assert.equal(rejected.errors.length, 2);
        assert.equal(rejected.cause, rejected.errors[0]);
        assert.equal((rejected.cause as NodeJS.ErrnoException).code, "ENOENT");
        assert.equal(rejected.errors[1], closeError);
        assert.deepEqual(closed, ["browser", "server"]);
      },
    );
  });

  test("reads capture props once before sealing and delivers the same read without a seal", async () => {
    for (const worldRoot of [
      undefined,
      { role: "hero", path: "hero/root", frame: "world" },
    ]) {
      let reads: number = 0;
      const readFile = fsDefault.readFile;
      const spy = vi.spyOn(fsDefault, "readFile").mockImplementation(((
        ...args: Parameters<typeof readFile>
      ) => {
        if (path.basename(String(args[0])) === "props.json") ++reads;
        return readFile(...args);
      }) as typeof readFile);
      syncBuiltinESMExports();
      try {
        const closed: string[] = [];
        await withCaptureProduction({
          closed,
          newPage: async (): Promise<never> => {
            throw new Error("page refused");
          },
        }, async ({ root, module }) => {
          await fs.writeFile(path.join(root, "props.json"), "{}\n");
          await assert.rejects(
            AutoMovieHostCapture.capture({
              root,
              env: {},
              request: AT_REQUEST,
              out: "out",
              source: {
                type: "draw",
                module,
                props: "props.json",
                ...(worldRoot === undefined ? {} : { worldRoot }),
              },
            }),
            /page refused/u,
          );
          assert.equal(reads, 1);
          assert.deepEqual(closed, ["browser", "server"]);
        });
      } finally {
        spy.mockRestore();
        syncBuiltinESMExports();
      }
    }
  });

  test("an interrupted draw rejects with the interruption and leaves its record unfinished", async () => {
    const controller: AbortController = new AbortController();
    const reason: Error = new Error("Interrupted by SIGINT.");
    const closed: string[] = [];
    await withCaptureProduction({
      closed,
      newPage: async () => ({ close: async () => {} }),
      render: {
        AutoMovieRenderCapture,
        AutoMovieRenderCaptureFolder,
        AutoMovieRenderDrawSession: {
          open: async () => ({
            subject: {
              name: "scene", durationSeconds: 1, fps: 24, width: 64, height: 64,
              views: [], marks: [], drawables: [],
            },
            drawing: async () => {
              controller.abort(reason);
              throw new Error("Target page, context or browser has been closed");
            },
            close: async () => {},
          }),
        },
      },
    }, async ({ root, module }) => {
      await assert.rejects(
        AutoMovieHostCapture.capture({
          root,
          env: {},
          request: AT_REQUEST,
          out: "out",
          source: { type: "draw", module },
          signal: controller.signal,
        }),
        (error: unknown): boolean => error === reason,
      );
      const record: { state?: string } = JSON.parse(
        await fs.readFile(
          captureRecordPath(path.join(root, "out"), AT_REQUEST.round),
          "utf8",
        ),
      );
      assert.equal(record.state, "running");
      assert.deepEqual(closed, ["browser", "server"]);
    });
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
