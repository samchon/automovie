import type { IAutoMovieEventSound, IAutoMovieResolvedCamera } from "@automovie/interface";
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

test("the direction is the place in the camera's frame, as long as the share of the source that lies there", (): void => {
  // The camera looks along -x, so what lies toward +z is to its left.
  const turned = { ...camera, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } } as IAutoMovieResolvedCamera;
  const heard: ReturnType<typeof sampleSoundOccurrence> = sampleSoundOccurrence({
    id: "crowd", kind: "arrival", time: 0, path: "$input.events[0]",
    // 3 m and 4 m away in the plane, and as much spread as distance.
    read: () => ({ success: true, value: { mass: { centroid: { x: -4, y: 0, z: 3 }, count: 9, variance: 25 } } }),
  }, (): IAutoMovieResolvedCamera => turned);
  assert.ok(heard.success);
  const { direction, pan } = heard.value;
  for (const [actual, expected] of [[direction.x, -0.6], [direction.y, 0], [direction.z, -0.8]] as const)
    assert.ok(Math.abs(actual - expected * Math.SQRT1_2) < 1e-12);
  assert.equal(pan, direction.x);
});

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

test("warns of each body of a contact that is not heard, and of none where the event declares its own source",(): void => {
  function warned(sound?: IAutoMovieEventSound): string[] {
    const heard: ReturnType<typeof sampleSoundOccurrence> = sampleSoundOccurrence({
      id: "drop", kind: "contact", time: 0, path: "$input.events[0]", sound,
      read: () => ({ success: true, value: {
        mass: { centroid: { x: 0, y: 0, z: -1 }, count: 1, variance: 0 },
        contact: (gaps) => {
          gaps.push({ missing: "size", subject: "bell" }, { missing: "material", subject: "rug" });
          return { participants: [{ subject: "clapper", material: "metal", edges: [0.3, 0.05, 0.05] }], impactSpeed: 1 };
        },
      } }),
    }, (): IAutoMovieResolvedCamera => camera);
    assert.ok(heard.success);
    assert.equal(heard.value.contact?.impactSpeed, 1);
    for (const { severity, path } of heard.warnings ?? [])
      assert.deepEqual([severity, path], ["warning", "$input.events[0]"]);
    return (heard.warnings ?? []).map(({ value }): string => value as string);
  }
  assert.deepEqual(warned(), ["bell", "rug"]);
  // A strike states how hard the bodies meet, and not how they sound.
  assert.deepEqual(warned({ strike: { impulse: 1, seconds: 0.01 } }), ["bell", "rug"]);
  assert.deepEqual(warned({ source: { type: "recording", asset: "drop.wav" } }), []);
});
