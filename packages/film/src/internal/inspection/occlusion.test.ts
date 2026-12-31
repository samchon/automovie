import type { IAutoMovieCameraInspection } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { occlusion } from "./occlusion";

test("reads visibility evidence only after framing and limit admission", (): void => {
  const counts: number[][] = [];
  for (const size of [1, 2, 8, 16]) {
    let limits = 0;
    let pixels = 0;
    let witnesses = 0;
    let limit = -1;
    const input: IAutoMovieCameraInspection = {
      framing: "outside",
      get maxOcclusionRatio() { limits++; return limit; },
      get pixels() { pixels++; return { isolated: 2, visible: 1 }; },
      get witnesses() { witnesses++; return { clear: -1, blocked: 2 }; },
    };
    for (let i = 0; i < size; i++) {
      for (const side of ["outside", "before-near", "past-far"] as const) {
        input.framing = side;
        assert.deepEqual(occlusion(input), { success: true, value: { status: "not-applicable" } });
      }
    }
    counts.push([limits, pixels, witnesses]);
    input.framing = "possible";
    for (let i = 0; i < size; i++) {
      const failure = occlusion(input);
      assert.ok(!failure.success);
      assert.deepEqual(failure.errors[0]!.segments, ["maxOcclusionRatio"]);
    }
    counts.push([limits, pixels, witnesses]);
    limit = 0.5;
    for (let i = 0; i < size; i++) assert.equal(occlusion(input).value?.status, "within-limit");
    counts.push([limits, pixels, witnesses]);
  }
  const both = occlusion({ framing: "possible", pixels: { isolated: 1, visible: 2 },
    witnesses: { clear: 1, blocked: 0 } });
  assert.ok(!both.success);
  assert.deepEqual(both.errors[0]!.segments, ["pixels"]);
  assert.equal(occlusion({ framing: "possible" }).value?.status, "unmeasured");
  assert.equal(occlusion({ framing: "possible", pixels: { isolated: 0, visible: 0 } }).value?.status,
    "no-target-pixels");
  const samples = { clear: 1, blocked: 2 };
  const result = occlusion({ framing: "possible", witnesses: samples });
  samples.blocked = 0;
  assert.deepEqual(result.value, { status: "witnesses", samples: { clear: 1, blocked: 2 } });
  assert.deepEqual(counts, [1, 2, 8, 16].flatMap((size) =>
    [[0, 0, 0], [size, 0, 0], [2 * size, size, 0]]));
});
