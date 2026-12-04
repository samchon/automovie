import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resampleProductionAudio } from "./resampleProductionAudio";

test("keeps both doubled-rate phases symmetric about an isolated impulse", (): void => {
  const source: Float32Array = new Float32Array(100);
  source[40] = 1;
  const output: Float32Array = resampleProductionAudio(source, 16000, 32000);
  assert.equal(output.length, 200);
  // The sinc and its window are both one at zero; only the cutoff gain acts.
  assert.equal(output[80], Math.fround(0.9));
  assert.equal(output[79], output[81]);
  assert.equal(output[78], output[82]);
  assert.ok(output[81]! > 0 && output[81]! < output[80]!);
  assert.equal(output[0], 0);
  source[40] = 0;
  assert.equal(output[80], Math.fround(0.9));
});

test("rounds a very short decimated source down to zero output frames", (): void => {
  assert.deepEqual(
    resampleProductionAudio(Float32Array.of(1), 48000, 16000),
    new Float32Array(0),
  );
});
