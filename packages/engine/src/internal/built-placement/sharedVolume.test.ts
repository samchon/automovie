import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sharedVolume } from "./sharedVolume";

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });

test("the overlap of two crossing boxes", () => {
  assert.equal(sharedVolume(box(0, 0, 0, 2, 2, 2), box(1, 1, 1, 3, 3, 3)), 1);
  assert.equal(sharedVolume(box(1, 1, 1, 3, 3, 3), box(0, 0, 0, 2, 2, 2)), 1);
});

test("a contained box shares all of itself", () => {
  assert.equal(sharedVolume(box(0, 0, 0, 4, 4, 4), box(1, 1, 1, 2, 3, 4)), 6);
});

test("touching or missing boxes share nothing", () => {
  assert.equal(sharedVolume(box(0, 0, 0, 1, 1, 1), box(1, 0, 0, 2, 1, 1)), 0);
  assert.equal(sharedVolume(box(0, 0, 0, 1, 1, 1), box(0, 5, 0, 1, 6, 1)), 0);
  // Missing on two axes must not multiply two negatives into a volume.
  assert.equal(sharedVolume(box(0, 0, 0, 1, 1, 1), box(2, 2, 0, 3, 3, 1)), 0);
});
