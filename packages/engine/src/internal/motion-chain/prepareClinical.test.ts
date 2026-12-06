import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareClinical } from "./prepareClinical";

// Flexion about +x, abduction about +z and twist about +y.
const axes = { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } };
const box = { min: -90, max: 90 };
const aboutX = (degrees: number) => ({ x: Math.sin((degrees * Math.PI) / 360), y: 0, z: 0, w: Math.cos((degrees * Math.PI) / 360) });
const swung = (q: { w: number }): number => (2 * Math.acos(Math.min(1, Math.abs(q.w))) * 180) / Math.PI;

describe("prepareClinical", () => {
  test("keeps an articulation inside its box as the same object", () => {
    const q = aboutX(30);
    assert.equal(prepareClinical({ flexion: box, abduction: box, twist: box }, axes)(q), q);
  });

  test("holds each clinical angle within its box", () => {
    const held = prepareClinical({ flexion: { min: -10, max: 45 }, abduction: box, twist: box }, axes)(aboutX(80));
    assert.ok(nclose(held.x, Math.sin(Math.PI / 8), 1e-12));
    assert.ok(nclose(swung(held), 45, 1e-9));
  });

  test("reads an absent axis as fixed at zero", () => {
    const held = prepareClinical({ flexion: null, abduction: box, twist: box }, axes)(aboutX(40));
    assert.ok(nclose(swung(held), 0, 1e-6));
  });

  test("blends a corner outside its swing cap back toward the neutral angles", () => {
    const held = prepareClinical({ flexion: box, abduction: box, twist: box, swingDeg: 40 }, axes)(aboutX(70));
    const swing: number = swung(held);
    assert.ok(swing <= 40 + 1e-9 && swing > 39.9, `${swing}`);
  });

  test("refuses boxes whose neutral angles lie outside the swing cap", () => {
    assert.throws(
      () => prepareClinical({ flexion: { min: 50, max: 90 }, abduction: { min: 50, max: 90 }, twist: null, swingDeg: 30 }, axes),
      RangeError,
    );
  });
});
