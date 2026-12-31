import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieCaptureRecord,
  IAutoMovieProductionCheckCapture,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderCaptureFolder,
  AutoMovieRenderPicture,
} from "@automovie/render";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { inspectProductionCheckCapture } from "./inspectProductionCheckCapture";

describe("inspectProductionCheckCapture", () => {
  const revision: string = "a".repeat(40);
  const picture = {
    width: 32,
    height: 18,
    pixels: new Uint8ClampedArray(32 * 18 * 4).fill(140),
  };
  const still: IAutoMovieProductionCheckCapture = {
    id: "support",
    title: "Foot rests on its support",
    scope: "front view at zero seconds",
    kind: "capture",
    subject: "walk",
    record: "record.json",
    view: "front",
    pass: "beauty",
    occurrence: "shot/0",
    diagnostic: { check: "support", key: "foot" },
    at: { type: "second", second: 0 },
  };
  const interval: IAutoMovieProductionCheckCapture = {
    ...still,
    at: { type: "frames", fromFrame: 0, endFrame: 2 },
  };
  // Two frames per second: output frame 1 is drawn at half a second.
  const first = { filmTime: 0, outputFrame: 0 };
  const last = { filmTime: 0.5, outputFrame: 1 };
  const checked = {
    scope: "shot/0",
    first,
    last,
    samples: 2,
    coverage: { check: "support", key: "foot", success: true, required: true },
  };

  /** A record of two frames. */
  interface IRecord {
    rows: readonly [object, object];
  }

  /** The record of the two retained stills, whose bytes have `fileSha256`. */
  function record(fileSha256: string): IRecord {
    const firstRow = {
      view: "front",
      pass: "beauty",
      success: true,
      file: "one.png",
      fileSha256,
      time: { seconds: 0, frame: 0 },
    };
    const lastRow = { ...firstRow, file: "two.png", time: { seconds: 0.5, frame: 1 } };
    const recorded = {
      revision,
      state: "complete",
      subject: { name: "walk" },
      rows: [firstRow, lastRow] as const,
      diagnostics: { episodes: [], coverage: [checked] },
    };
    return recorded;
  }

  async function withStills(
    run: (root: string, recorded: IRecord) => Promise<void>,
  ): Promise<void> {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-check-capture-"));
    try {
      const png: Uint8Array = await AutoMovieRenderPicture.encodeRasterPng(picture);
      await fs.writeFile(path.join(root, "one.png"), png);
      await fs.writeFile(path.join(root, "two.png"), png);
      await run(root, record(createHash("sha256").update(png).digest("hex")));
    } finally {
      await fs.rm(root, { recursive: true });
    }
  }

  async function state(
    check: IAutoMovieProductionCheckCapture,
    record: unknown,
    root: string,
  ): Promise<string> {
    return (await inspectProductionCheckCapture(check, record, root)).state;
  }

  test.each([2, 4])("reads the capture rows once for each of %i independent checks", async (count) => {
    await withStills(async (root, recorded) => {
      let reads = 0;
      const counted = { ...recorded, get rows() { ++reads; return recorded.rows; } };
      for (let i = 0; i < count; ++i)
        assert.equal(await state(i % 2 ? interval : still, counted, root), "passed");
      assert.equal(reads, count);
    });
  });

  test("passes stills only with their retained bytes, under their own names beside the record", async () => {
    await withStills(async (root: string, record: IRecord): Promise<void> => {
      assert.deepEqual(await inspectProductionCheckCapture(interval, record, root), {
        state: "passed",
        message: "2 requested samples checked.",
        evidence: "record.json",
      });

      const onePath: string = path.join(root, "one.png");
      const states: string[] = [];
      // The bytes are there, but as a file of another folder or of another kind.
      for (const name of ["one", "two"])
        await fs.copyFile(path.join(root, `${name}.png`), path.join(root, `${name}.bin`));
      const [first, second] = record.rows;
      for (const [recorded, one, two] of [
        ["rounds/record.json", "../one.png", "../two.png"],
        ["record.json", "one.bin", "two.bin"],
      ] as const)
        states.push(
          await state(
            { ...interval, record: recorded },
            { ...record, rows: [{ ...first, file: one }, { ...second, file: two }] },
            root,
          ),
        );
      await fs.writeFile(onePath, "corrupt still");
      states.push(await state(interval, record, root));
      const replacement: Uint8ClampedArray = picture.pixels.slice();
      replacement[0] = 0;
      await fs.writeFile(onePath, await AutoMovieRenderPicture.encodeRasterPng({ ...picture, pixels: replacement }));
      states.push(await state(interval, record, root));
      await fs.rm(onePath);
      states.push(await state(interval, record, root));
      // A folder under the name of a still is no still, and no failure to report.
      await fs.mkdir(onePath);
      states.push(await state(interval, record, root));
      assert.deepEqual(states, states.map((): string => "unobserved"));
    });
  });

  /** Draw one capture round of a 4-second, 2 fps subject into `captures/`. */
  async function drawRound(
    root: string,
    query: string,
    hasFinding: (seconds: number) => boolean = (): boolean => false,
    retimed: boolean = false,
  ): Promise<Extract<IAutoMovieCaptureRecord, { state: "complete" }>> {
    const planned = AutoMovieRenderCapture.plan({
      request: AutoMovieRenderCapture.parsePlanRequest(new URLSearchParams(query)),
      subject: { ...picture, name: "walk", durationSeconds: 4, fps: 2, views: ["front"], drawables: [], marks: [] },
      cuts: [],
    });
    assert.ok(planned.success, JSON.stringify(planned));
    const plan: IAutoMovieCapturePlan = planned.value;
    const captured = await AutoMovieRenderCapture.run({
      plan,
      draw: async (cell: IAutoMovieCaptureCell): Promise<IAutoMovieCaptureDrawing> => ({
        picture: { ...picture, pixels: picture.pixels.slice() },
        labels: [],
        diagnostics: {
          scope: checked.scope,
          time: {
            filmTime: cell.time.seconds,
            shot: { path: checked.scope, time: cell.time.seconds - (retimed ? 0.25 : 0) },
          },
          findings: hasFinding(cell.time.seconds)
            ? [
                {
                  check: "support",
                  key: "foot",
                  code: "unsupported-foot",
                  paths: ["foot"],
                  category: "error",
                  confidence: "confirmed",
                  message: "Foot leaves its support.",
                  witness: { rank: cell.time.seconds === 0 ? 9 : 1 },
                },
              ]
            : [],
          coverage: [{ ...checked.coverage, success: true }],
        },
      }),
      folder: await AutoMovieRenderCaptureFolder.open({
        storage: fs,
        root: path.join(root, "captures"),
        round: plan.request.round,
        compare: plan.request.compare,
      }),
      revision,
      match: "cell",
    });
    assert.ok(captured.success, JSON.stringify(captured));
    return captured.value;
  }

  test("scopes compared rounds to the selected native frame, a retimed shot and an off-grid instant", async () => {
    await withStills(async (root: string): Promise<void> => {
      async function verify(check: IAutoMovieProductionCheckCapture): Promise<string> {
        const record: unknown = JSON.parse(await fs.readFile(path.join(root, check.record), "utf8"));
        return state(check, record, root);
      }
      await drawRound(root, "views=front&passes=graphics&at=0,0.5,1,3&round=before", (): boolean => true);
      await drawRound(root, "views=front&passes=graphics&at=0,1&round=after&compare=before");
      const corrected: IAutoMovieProductionCheckCapture = {
        ...still,
        record: "captures/rounds/after/record.json",
        pass: "graphics",
        at: { type: "second", second: 1 },
      };
      await drawRound(root, "views=front&passes=graphics&at=3&round=retimed&compare=before", undefined, true);
      await drawRound(root, "views=front&passes=graphics&at=1,3.25&round=off-grid", (seconds: number): boolean => seconds === 3.25);
      const offGrid: IAutoMovieProductionCheckCapture = {
        ...corrected,
        record: "captures/rounds/off-grid/record.json",
        at: { type: "frames", fromFrame: 2, endFrame: 3 },
      };
      assert.deepEqual(
        {
          local: await verify(corrected),
          localFrame: await verify({ ...corrected, at: { type: "frames", fromFrame: 2, endFrame: 3 } }),
          overlap: await verify({
            ...corrected,
            record: "captures/rounds/retimed/record.json",
            at: { type: "second", second: 3 },
          }),
          offGrid: await verify(offGrid),
          atOffGrid: await verify({ ...offGrid, at: { type: "second", second: 3.25 } }),
        },
        { local: "passed", localFrame: "passed", overlap: "unobserved", offGrid: "passed", atOffGrid: "failed" },
      );
    });
  });

  test("treats a replaced alpha channel of a retained still as a byte change", async () => {
    await withStills(async (root: string): Promise<void> => {
      const alpha: Extract<IAutoMovieCaptureRecord, { state: "complete" }> = await drawRound(
        root,
        "views=front&passes=graphics&at=1&round=alpha",
      );
      const check: IAutoMovieProductionCheckCapture = {
        ...still,
        record: "captures/rounds/alpha/record.json",
        pass: "graphics",
        at: { type: "second", second: 1 },
      };
      const record: unknown = JSON.parse(await fs.readFile(path.join(root, check.record), "utf8"));
      assert.equal(await state(check, record, root), "passed");
      const row: IAutoMovieCaptureCellRecord = alpha.rows[0]!;
      assert.ok(row.success);
      const changed: Uint8ClampedArray = picture.pixels.slice();
      changed[3] = 0;
      await fs.writeFile(
        path.join(root, path.dirname(check.record), row.file),
        await AutoMovieRenderPicture.encodeRasterPng({ ...picture, pixels: changed }, { alpha: true }),
      );
      assert.equal(await state(check, record, root), "unobserved");
    });
  });
});
