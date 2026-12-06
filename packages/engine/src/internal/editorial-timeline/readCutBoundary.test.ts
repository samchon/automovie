import type { IAutoMovieChannel } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import type { CutBoundary } from "./CutBoundary";
import { readCutBoundary } from "./readCutBoundary";

const CHANNEL: IAutoMovieChannel = { kind: "pointer", pointer: "/props/a", valueType: "vec3" };

const PLACES: ReadonlyMap<string, number> = new Map([
  ["a", 0],
  ["b", 1],
]);

function read(boundary: CutBoundary, key: string) {
  const out = new AutoMovieEngineViolationCollector();
  const value = readCutBoundary(boundary, key, "outgoing entry 0 at 2s", "$p", out);
  return {
    value,
    findings: out.items.map(({ kind, path, expected, value }) => [kind, path, expected, value]),
  };
}

describe("readCutBoundary", (): void => {
  test("returns an active channel's value without a finding", (): void => {
    assert.deepEqual(
      read({ success: true, places: PLACES, channels: [undefined, { channel: CHANNEL, value: [1, 2, 3] }] }, "b"),
      { value: [1, 2, 3], findings: [] },
    );
  });

  test("refuses a sampling fault with its message", (): void => {
    assert.deepEqual(read({ success: false, fault: "bad clip" }, "a"), {
      value: undefined,
      findings: [["type", "$p", "outgoing entry 0 at 2s object motion could not be sampled: bad clip", "a"]],
    });
  });

  test("refuses a channel whose inclusive sample is not a left limit", (): void => {
    assert.deepEqual(
      read(
        {
          success: true,
          places: PLACES,
          channels: [{ channel: CHANNEL, value: [0] }, undefined],
          discontinuities: [true, false],
        },
        "a",
      ),
      {
        value: undefined,
        findings: [["type", "$p", "outgoing entry 0 at 2s requires a left limit at a track start, STEP key or loop wrap", "a"]],
      },
    );
  });

  test("refuses a channel no active track samples, known or not", (): void => {
    const boundary: CutBoundary = { success: true, places: PLACES, channels: [undefined, undefined] };
    const expected: string =
      "outgoing entry 0 at 2s lacks an active object-motion track for the requested prop channel";
    assert.deepEqual(read(boundary, "a").findings, [["type", "$p", expected, "a"]]);
    assert.deepEqual(read(boundary, "zzz").findings, [["type", "$p", expected, "zzz"]]);
  });
});
