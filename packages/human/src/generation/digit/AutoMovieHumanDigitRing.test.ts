import { nclose } from "@automovie/config";
import type { IAutoMovieHumanDigitSection } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanDigitRing } from "./AutoMovieHumanDigitRing";

type P = [number, number];

const SHAPE: IAutoMovieHumanDigitSection.IShape = {
  width: 8,
  palmar: 6,
  dorsal: 4.5,
  side: 2.4,
  palmarApex: 1.2,
  dorsalApex: 0.9,
};

/**
 * The value, first and second derivative of the uniform periodic cubic
 * B-spline of `controls` at knot `k`, in the ring's phase.
 */
function knot(controls: readonly P[], k: number): [P, P, P] {
  const n: number = controls.length;
  const h: number = (2 * Math.PI) / n;
  const [b, a, c] = [controls[(k - 1 + n) % n]!, controls[k]!, controls[(k + 1) % n]!];
  const each = (f: (b: number, a: number, c: number) => number): P => [f(b[0], a[0], c[0]), f(b[1], a[1], c[1])];
  return [
    each((b, a, c) => (b + 4 * a + c) / 6),
    each((b, _, c) => (c - b) / (2 * h)),
    each((b, a, c) => (b - 2 * a + c) / (h * h)),
  ];
}

/**
 * A digit's four-guide section ring.
 *
 * Scenarios:
 *
 * 1. The ring passes through its four guides, the side points at the width
 *    and the midlines at the palmar and dorsal heights, turning from the
 *    radial side toward the palm, with each guide's curvature square to its
 *    tangent and toward the bone.
 * 2. The radial and ulnar halves mirror each other, and with equal palmar and
 *    dorsal halves the palm and back mirror too.
 * 3. A count that is not a multiple of four of at least 16 is refused.
 */
describe("AutoMovieHumanDigitRing", (): void => {
  test("passes through its four guides turning toward the palm", (): void => {
    for (const count of [16, 32, 48]) {
      const controls: P[] = AutoMovieHumanDigitRing.controls(SHAPE, count);
      assert.equal(controls.length, count);
      const expected: [P, P, P][] = [
        // point, unit tangent, direction of the curvature vector
        [[8, 0], [0, 1], [-1, 0]],
        [[0, 6], [-1, 0], [0, -1]],
        [[-8, 0], [0, -1], [1, 0]],
        [[0, -4.5], [1, 0], [0, 1]],
      ];
      expected.forEach(([point, tangent, inward], j: number): void => {
        const [value, d1, d2] = knot(controls, (j * count) / 4);
        assert.ok(nclose(value[0], point[0], 1e-9) && nclose(value[1], point[1], 1e-9), `${count} ${j}`);
        const speed: number = Math.hypot(...d1);
        assert.ok(nclose(d1[0] / speed, tangent[0], 1e-9) && nclose(d1[1] / speed, tangent[1], 1e-9));
        const along: number = (d2[0] * d1[0] + d2[1] * d1[1]) / speed;
        const kappa: P = [(d2[0] - along * tangent[0]) / (speed * speed), (d2[1] - along * tangent[1]) / (speed * speed)];
        const size: number = Math.hypot(...kappa);
        assert.ok(size > 0);
        assert.ok(nclose(kappa[0] / size, inward[0], 1e-9) && nclose(kappa[1] / size, inward[1], 1e-9));
      });
    }
  });

  test("mirrors its halves", (): void => {
    const count: number = 32;
    const ring: P[] = AutoMovieHumanDigitRing.controls(SHAPE, count);
    for (let m: number = 0; m < count; m++) {
      const mirror: P = ring[(count / 2 - m + count) % count]!;
      assert.ok(nclose(mirror[0], -ring[m]![0], 1e-9) && nclose(mirror[1], ring[m]![1], 1e-9), `${m}`);
    }
    const even: P[] = AutoMovieHumanDigitRing.controls({ ...SHAPE, dorsal: SHAPE.palmar, dorsalApex: SHAPE.palmarApex }, count);
    for (let m: number = 0; m < count; m++) {
      const mirror: P = even[(count - m) % count]!;
      assert.ok(nclose(mirror[0], even[m]![0], 1e-9) && nclose(mirror[1], -even[m]![1], 1e-9), `${m}`);
    }
  });

  test("refuses a count it cannot split into four sectors", (): void => {
    for (const count of [12, 18, 30]) assert.throws(() => AutoMovieHumanDigitRing.controls(SHAPE, count), /multiple of 4 of at least 16/u);
  });
});
