import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { planDeliveryAudioDecode } from "./planDeliveryAudioDecode";

describe("planDeliveryAudioDecode", () => {
  test("decodes only the first audio stream to 32-bit float PCM on stdout", () => {
    const plan: string[] = planDeliveryAudioDecode("my film.mp4");
    const input: number = plan.indexOf("-i");
    assert.equal(plan[input + 1], "my film.mp4");
    const output: string[] = plan.slice(input + 2);
    assert.equal(output[output.indexOf("-map") + 1], "0:a:0");
    assert.ok(output.includes("-vn"));
    assert.equal(output[output.indexOf("-f") + 1], "f32le");
    assert.equal(output.at(-1), "pipe:1");
  });
});
