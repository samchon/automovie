import type { IAutoMovieResolvedCamera } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sampleSoundOccurrence } from "./sampleSoundOccurrence";

const camera = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
} as IAutoMovieResolvedCamera;

function sample(sound?: { referenceMeters?: number }): ReturnType<typeof sampleSoundOccurrence> {
  return sampleSoundOccurrence({
    id: "bell", kind: "arrival", time: 0, path: "$input.events[0]", sound,
    read: () => ({ success: true, value: { mass: { centroid: { x: 0, y: 0, z: -40 }, count: 1, variance: 0 } } }),
  }, (): IAutoMovieResolvedCamera => camera);
}

test("a source is heard at its reference distance over the distance, and at one metre when it declares none", (): void => {
  const bell: ReturnType<typeof sample> = sample({ referenceMeters: 10 });
  assert.ok(bell.success);
  assert.equal(bell.value.attenuation, 1 / 4);
  assert.deepEqual(bell.value.sound, { referenceMeters: 10 });
  const plain: ReturnType<typeof sample> = sample();
  assert.ok(plain.success);
  assert.equal(plain.value.attenuation, 1 / 40);
  assert.equal("sound" in plain.value, false);
  const refused: ReturnType<typeof sample> = sample({ referenceMeters: 0 });
  assert.equal(refused.success, false);
  assert.equal(refused.errors[0]!.path, "$input.events[0].sound.referenceMeters");
});
