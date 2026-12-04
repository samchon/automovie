import assert from "node:assert/strict";
import { test } from "node:test";

import { readCaptureHostOptions } from "../capture/readCaptureHostOptions";
import { readRenderOptions } from "../render/readRenderOptions";
import { readPageTimeout } from "./readPageTimeout";

void test("uses a two-minute default and preserves the caller's millisecond budget", () => {
  assert.equal(readPageTimeout(undefined), 120_000);
  assert.equal(readPageTimeout("6e5"), 600_000);
  assert.equal(readPageTimeout(42_500), 42_500);
});

void test("capture and video keep the draw budget out of the image request", () => {
  for (const read of [readCaptureHostOptions, readRenderOptions]) {
    for (const [raw, timeout] of [
      [undefined, 120_000],
      ["1", 1],
      ["2147483647", 2_147_483_647],
      ["600000", 600_000],
    ] as const) {
      const input = new Map([["module", "src/scene.ts"], ["subject", "opening"]]);
      if (raw !== undefined) input.set("timeout-ms", raw);
      const host = read(input);
      assert.equal(host.timeout, timeout);
      assert.deepEqual([...host.request], [["subject", "opening"]]);
      assert.equal(input.get("timeout-ms"), raw);
    }
  }
});
