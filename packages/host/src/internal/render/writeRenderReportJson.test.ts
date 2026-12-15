import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { writeRenderReportJson } from "./writeRenderReportJson";

describe("writeRenderReportJson", (): void => {
  test("writes pretty JSON for normal reports and falls back to compact and streamed JSON on RangeError", async (): Promise<void> => {
    const dir: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-report-json-"),
    );
    try {
      const payload = {
        subject: "film",
        count: 3,
        empty: null,
        nested: [{ ok: true, label: 'quote"here' }, "tail"],
      };

      // 1. Normal path writes two-space indented JSON with trailing newline.
      const normalFile: string = path.join(dir, "normal.json");
      await writeRenderReportJson(normalFile, payload);
      const normalText: string = await fs.readFile(normalFile, "utf8");
      assert.equal(normalText, JSON.stringify(payload, null, 2) + "\n");

      // 2. First RangeError falls back to compact JSON.stringify.
      let compactAttempts: number = 0;
      const compactFile: string = path.join(dir, "compact.json");
      await writeRenderReportJson(compactFile, {
        toJSON(): unknown {
          compactAttempts++;
          if (compactAttempts === 1)
            throw new RangeError("Invalid string length");
          return payload;
        },
      });
      const compactText: string = await fs.readFile(compactFile, "utf8");
      assert.equal(compactAttempts, 2);
      assert.equal(compactText, JSON.stringify(payload) + "\n");

      // 3. Repeated RangeError streams compact JSON directly to disk, matching JSON semantics.
      let streamAttempts: number = 0;
      const streamFile: string = path.join(dir, "streamed.json");
      const rich = {
        ...payload,
        omittedUndefined: undefined,
        omittedFn: (): void => {},
        withToJson: {
          toJSON(): { inner: number } {
            return { inner: 42 };
          },
        },
        arrayWithUndefined: [1, undefined, null, "x"],
        large: "a".repeat(70_000),
      };
      await writeRenderReportJson(streamFile, {
        toJSON(): unknown {
          streamAttempts++;
          if (streamAttempts <= 2)
            throw new RangeError("Invalid string length");
          return rich;
        },
      });
      const streamedText: string = await fs.readFile(streamFile, "utf8");
      assert.equal(streamAttempts, 3);
      assert.equal(streamedText, JSON.stringify(rich) + "\n");
      assert.deepEqual(JSON.parse(streamedText), JSON.parse(JSON.stringify(rich)));
    } finally {
      await fs.rm(dir, { recursive: true });
    }
  });
});
