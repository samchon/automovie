import type {
  IAutoMovieProductionCheckDelivery,
  IAutoMovieProductionCheck,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { createRenderReport } from "../../test/render/createRenderReport";
import { inspectProductionCheckDelivery } from "./inspectProductionCheckDelivery";

describe("inspectProductionCheckDelivery", () => {
  const delivery: IAutoMovieProductionCheckDelivery = {
    id: "delivery",
    title: "The delivery's file and depth guide match",
    scope: "whole movie and recorded control",
    kind: "delivery",
    subject: "walk",
    report: "render-report.json",
    controls: ["depth"],
  };
  const sha256 = (text: string): string =>
    createHash("sha256").update(text).digest("hex");
  const filmSha256: string = sha256("film");
  // The second frame of an 8 fps clock, as accumulated by the renderer.
  const authoredSecond: number = 0.12500000000000003;
  const published = createRenderReport({
    subject: "walk",
    source: { file: ".render-DbXdf0/film.mp4", sha256: filmSha256 },
    frames: [
      { index: 0, seconds: 0, hash: filmSha256 },
      { index: 1, seconds: authoredSecond, hash: filmSha256 },
    ],
    delivery: {
      source: { sha256: filmSha256 },
      expected: { frameCount: 2, frameRate: [8, 1] },
      streams: { video: { success: false, type: "missing" } },
    },
  });
  const frameDigest: string = sha256("depth");
  const channel = {
    pass: "depth",
    convention: {
      pass: "depth",
      kind: "linear",
      ranges: [{ frame: 0, nearMetres: 0, farMetres: 20 }],
    },
    inputPattern: "frame_%05d.depth.png",
    frameCount: 2,
    sequenceSha256: sha256(`${frameDigest}\n${frameDigest}\n`),
    frames: [
      { index: 0, seconds: 0, sha256: frameDigest },
      { index: 1, seconds: authoredSecond, sha256: frameDigest },
    ],
  };
  const controls = {
    film: "walk",
    filmSha256,
    clock: { frameCount: 2, frameRate: [8, 1], width: 10, height: 6 },
    channels: [channel],
  };
  const controlsEvidence: string = path.join("controls", "record.json");

  async function withDelivery(
    run: (
      write: (
        report: unknown,
        record?: unknown,
      ) => Promise<
        Pick<
          IAutoMovieProductionCheck.IResult,
          "state" | "message" | "evidence"
        >
      >,
      root: string,
    ) => Promise<void>,
  ): Promise<void> {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-check-delivery-"),
    );
    try {
      await fs.mkdir(path.join(root, "controls"));
      await run(async (report, record = controls) => {
        await fs.writeFile(
          path.join(root, delivery.report),
          typeof report === "string" ? report : JSON.stringify(report),
        );
        await fs.writeFile(
          path.join(root, controlsEvidence),
          JSON.stringify(record),
        );
        return inspectProductionCheckDelivery(
          delivery,
          root,
          async (file: string) =>
            createHash("sha256")
              .update(await fs.readFile(file))
              .digest("hex"),
        );
      }, root);
    } finally {
      await fs.rm(root, { recursive: true });
    }
  }

  test("reads an absent report as not run and binds a published movie with its required controls", async () => {
    await withDelivery(async (write, root) => {
      assert.deepEqual(
        await inspectProductionCheckDelivery(delivery, root, async () => ""),
        {
          state: "not-run",
          message: "Render walk and inspect its latest report.",
          evidence: delivery.report,
        },
      );
      const missingMovie = await write(published);
      assert.deepEqual(
        [missingMovie.state, missingMovie.message],
        ["unobserved", "Restore the published movie at film.mp4."],
      );
      await fs.writeFile(path.join(root, "film.mp4"), "film");
      assert.deepEqual(await write(published), {
        state: "passed",
        message: `Published bytes match film.mp4. The control record for depth matches at ${controlsEvidence}. Use its frame digests to verify the image files for transfer.`,
        evidence: delivery.report,
      });
      await fs.rm(path.join(root, controlsEvidence));
      assert.deepEqual(
        await inspectProductionCheckDelivery(
          delivery,
          root,
          async () => filmSha256,
        ),
        {
          state: "unobserved",
          message: `Restore the control record for depth at ${controlsEvidence}.`,
          evidence: controlsEvidence,
        },
      );
    });
  });

  test("leaves an incomplete, duplicated, mis-timed or mis-clocked control record unobserved", async () => {
    await withDelivery(async (write, root) => {
      await fs.writeFile(path.join(root, "film.mp4"), "film");
      for (const malformed of [
        { ...controls, channels: [{ ...channel, frames: [] }] },
        {
          ...controls,
          channels: [
            {
              ...channel,
              frames: [
                channel.frames[0]!,
                { ...channel.frames[1]!, seconds: 0.125 },
              ],
            },
          ],
        },
        { ...controls, channels: [channel, channel] },
        {
          ...controls,
          channels: [{ ...channel, sequenceSha256: "0".repeat(64) }],
        },
        { ...controls, clock: { ...controls.clock, frameRate: [2, 1] } },
      ]) {
        const result = await write(published, malformed);
        assert.deepEqual(
          [result.state, result.evidence],
          ["unobserved", controlsEvidence],
        );
      }
    });
  });

  test("leaves a malformed or unbound report unobserved", async () => {
    await withDelivery(async (write, root) => {
      await fs.writeFile(path.join(root, "film.mp4"), "film");
      assert.deepEqual(await write("{"), {
        state: "unobserved",
        message: "Rerender walk: render-report.json is not a JSON object.",
        evidence: delivery.report,
      });
      const untimed = await write({ ...published, frames: [] });
      assert.deepEqual(
        [untimed.state, untimed.message],
        [
          "unobserved",
          "Rerender walk to record the frame indices and times for its required controls.",
        ],
      );
      for (const [field, unbound] of [
        ["video", { ...published, video: "./film.mp4" }],
        [
          "source",
          { ...published, source: { ...published.source, sha256: "" } },
        ],
      ] as const)
        assert.deepEqual(await write(unbound), {
          state: "unobserved",
          message: `Rerender walk: render-report.json is damaged at ${field}.`,
          evidence: delivery.report,
        });
      assert.equal(
        (await write({ ...published, subject: "run" })).state,
        "unobserved",
      );
    });
  });

  test("marks replaced bytes or old controls stale and keeps the previous output after a blocked attempt", async () => {
    await withDelivery(async (write, root) => {
      await fs.writeFile(path.join(root, "film.mp4"), "film");
      const oldControls = await write(published, {
        ...controls,
        filmSha256: "0".repeat(64),
      });
      assert.deepEqual(
        [oldControls.state, oldControls.message],
        ["stale", "The control record is bound to a different film."],
      );
      await fs.writeFile(path.join(root, "film.mp4"), "new film");
      assert.deepEqual(await write(published), {
        state: "stale",
        message: "The bytes of film.mp4 differ from its published report.",
        evidence: delivery.report,
      });
      assert.deepEqual(
        await write({
          ...published,
          status: "blocked",
          output: "film.mp4",
          video: null,
          failure: { message: "audit failed" },
        }),
        {
          state: "failed",
          message:
            "Latest render blocked. audit failed Previous output: film.mp4.",
          evidence: delivery.report,
        },
      );
    });
  });

  test("fails a movie that was published with findings and names them", async () => {
    await withDelivery(async (write, root) => {
      await fs.writeFile(path.join(root, "film.mp4"), "film");
      assert.deepEqual(
        await write({
          ...published,
          findings: ["drawn black (0 s) to 1 s", "lip-sync late"],
        }),
        {
          state: "failed",
          message:
            "film.mp4 is published with 2 findings: drawn black (0 s) to 1 s | lip-sync late",
          evidence: delivery.report,
        },
      );
      assert.equal((await write({ ...published, findings: [] })).state, "passed");
    });
  });
});
