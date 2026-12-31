import assert from "node:assert/strict";
import { test } from "vitest";

import { dialogueInput } from "../../test-inputs.ts";

test("keeps the dialogue digest input in the one WAVE allocation, independent of the source samples", () => {
  for (const count of [0, 8, 16]) {
    const samples = new Float32Array(count + 2).subarray(1, count + 1);
    if (count) samples.set([0.5, -1, -0]);
    const { pcm, data, request, sourceSampleRate, sourceSamples } =
      dialogueInput("a line", samples, 24000);
    assert.equal(request.text, "a line");
    assert.equal(sourceSampleRate, 24000);
    assert.equal(sourceSamples, count);
    assert.equal(data.buffer, pcm.buffer);
    assert.equal(data.byteOffset, pcm.byteOffset + 44);
    assert.equal(pcm.length, 44 + count * 4);
    const header = new DataView(pcm.buffer, pcm.byteOffset, 44);
    assert.equal(header.getUint32(4, true), pcm.length - 8);
    assert.equal(header.getUint32(24, true), 24000);
    assert.equal(header.getUint32(28, true), 96000);
    assert.equal(header.getUint32(40, true), data.length);
    assert.equal(new TextDecoder().decode(pcm.subarray(8, 16)), "WAVEfmt ");
    samples.fill(0);
    if (count)
      assert.deepEqual([...data.subarray(0, 12)], [0, 0, 0, 63, 0, 0, 128, 191, 0, 0, 0, 128]);
  }
});
