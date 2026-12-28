import assert from "node:assert/strict";
import { createHook, type AsyncHook } from "node:async_hooks";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { writeRenderReportJson } from "./writeRenderReportJson";

describe("writeRenderReportJson", (): void => {
  /** Run with the name of a file in a folder of its own. */
  async function withFile(run: (file: string) => Promise<void>): Promise<void> {
    const dir: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-report-json-"),
    );
    try {
      await run(path.join(dir, "report.json"));
    } finally {
      await fs.rm(dir, { recursive: true });
    }
  }

  /** A report whose whole text fails once, as one longer than V8's longest string does. */
  function tooLong(report: unknown): { toJSON(): unknown } {
    let attempts: number = 0;
    return {
      toJSON(): unknown {
        if (++attempts === 1) throw new RangeError("Invalid string length");
        return report;
      },
    };
  }

  test("indents a report that one string holds, and writes a longer one as the same data in pieces", async (): Promise<void> => {
    await withFile(async (file: string): Promise<void> => {
      const report = {
        subject: "film",
        count: 3,
        empty: null,
        nested: [{ ok: true, label: 'quote"here' }, "tail"],
        large: "해".repeat(70_000),
      };
      await writeRenderReportJson(file, report);
      assert.equal(await fs.readFile(file, "utf8"), JSON.stringify(report, null, 2) + "\n");
      await writeRenderReportJson(file, tooLong(report));
      assert.equal(await fs.readFile(file, "utf8"), JSON.stringify(report) + "\n");
      await assert.rejects(
        writeRenderReportJson(file, { toJSON: (): never => { throw new Error("broken"); } }),
        /broken/u,
      );
    });
  });

  test("waits for the disk by the length of the text, and not for each value", async (): Promise<void> => {
    await withFile(async (file: string): Promise<void> => {
      const report = {
        frames: Array.from({ length: 5_000 }, (_: unknown, at: number) => ({ at, view: ["front", at / 7] })),
        times: Array.from({ length: 50_000 }, (_: unknown, at: number): number => at / 24),
      };
      const text: string = JSON.stringify(report) + "\n";
      let promises: number = 0;
      const hook: AsyncHook = createHook({
        init: (_: number, type: string): void => {
          if (type === "PROMISE") ++promises;
        },
      }).enable();
      try {
        await writeRenderReportJson(file, tooLong(report));
      } finally {
        hook.disable();
      }
      assert.equal(await fs.readFile(file, "utf8"), text);
      // A piece costs a few promises of the file system, and the report holds 65,000 values.
      const pieces: number = Math.ceil(text.length / 65_536);
      assert.ok(promises <= 100 * (pieces + 3), `${promises} promises for ${pieces} pieces`);
    });
  });
});
