import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { createRenderReport } from "../test/render/createRenderReport";
import type { IRenderReportReading } from "./IRenderReportReading";
import { readRenderReport } from "./readRenderReport";

describe("readRenderReport", () => {
  async function read(
    ...reports: readonly unknown[]
  ): Promise<IRenderReportReading[]> {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-report-"),
    );
    try {
      const file: string = path.join(root, "report.json");
      const readings: IRenderReportReading[] = [];
      for (const report of reports) {
        if (report !== undefined)
          await fs.writeFile(
            file,
            typeof report === "string" ? report : JSON.stringify(report),
          );
        readings.push(await readRenderReport(file, "report.json"));
      }
      return readings;
    } finally {
      await fs.rm(root, { recursive: true });
    }
  }

  test("returns a complete report, and one from before its format was numbered", async () => {
    const { format: _format, output: _output, ...old } = createRenderReport({
      frames: [{ index: 0, seconds: 0, hash: "a" }],
    });
    for (const reading of await read(createRenderReport({}), old)) {
      assert.ok(reading.success);
      assert.equal(reading.report.output, "film.mp4");
    }
    const [blocked] = await read({ ...old, status: "blocked", video: null, source: null });
    assert.ok(blocked?.success);
    assert.equal(blocked.report.output, null);
  });

  test("tells a missing, a malformed and a newer report apart and names the first wrong field", async () => {
    const report = createRenderReport({});
    const { frames: _frames, ...unframed } = report;
    const readings: IRenderReportReading[] = await read(
      undefined,
      "{",
      { ...report, format: 2 },
      unframed,
      { ...report, video: "../film.mp4" },
      { ...report, video: null },
      { ...report, source: { file: "film.mp4", sha256: "" } },
      { ...report, delivery: { expected: { frameCount: 1 } } },
      { ...report, findings: [""] },
    );
    assert.deepEqual(
      readings.map((reading) =>
        reading.success ? null : [reading.type, reading.reason],
      ),
      [
        ["missing", "report.json does not exist"],
        ["damaged", "report.json is not a JSON object"],
        ["other-format", "report.json has format 2, and this version reads 1"],
        ["damaged", "report.json is damaged at frames"],
        ["damaged", "report.json is damaged at video"],
        ["damaged", "report.json is damaged at video"],
        ["damaged", "report.json is damaged at source"],
        ["damaged", "report.json is damaged at delivery"],
        ["damaged", "report.json is damaged at findings"],
      ],
    );
  });
});
