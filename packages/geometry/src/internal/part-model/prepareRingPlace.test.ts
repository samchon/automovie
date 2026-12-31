import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftBoundaryEnd } from "./ILoftBoundaryEnd";
import { prepareRingPlace } from "./prepareRingPlace";

type Controls = ReturnType<ILoftBoundaryEnd["cubic"]>;

const at = (x: number, y: number): IAutoMovieVector3 => ({ x, y, z: 0 });

/** A ring of the given cubics, which counts how many of them are read. */
const ringOf = (first: number, cubics: readonly Controls[]) => {
  const reads = { count: 0 };
  const phaseOf = (i: number): number => first + i / cubics.length;
  return {
    reads,
    ring: {
      marks: cubics.map(([point], i) => ({ mark: undefined, corner: true, phase: phaseOf(i), point })),
      cubic: (from: number): Controls => {
        reads.count += 1;
        return cubics[Math.round((from - first) * cubics.length)]!;
      },
    },
  };
};

/** A straight side as a cubic with even speed. */
const side = (a: IAutoMovieVector3, b: IAutoMovieVector3): Controls => {
  const on = (share: number): IAutoMovieVector3 => at(a.x + share * (b.x - a.x), a.y + share * (b.y - a.y));
  return [a, on(1 / 3), on(2 / 3), b];
};

test("the nearest place of a square lies at the foot of the point or at a corner, and each side is read once", () => {
  const corners = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
  const { ring, reads } = ringOf(0.1, corners.map((corner, i) => side(corner, corners[(i + 1) % 4]!)));
  const place = prepareRingPlace(ring);
  for (const [point, phase, gap, piece] of [
    [at(0.3, -0.2), 0.1 + 0.3 / 4, 0.2, 0],
    [at(0.9, 0.7), 0.1 + 1.7 / 4, 0.1, 1],
    [at(-3, 0.25), 0.1 + 3.75 / 4, 3, 3],
    [at(1.3, 1.4), 0.1 + 2 / 4, 0.5, 1],
    [at(0.6, 1), 0.1 + 2.4 / 4, 0, 2],
  ] as const) {
    const found = place(point);
    assert.ok(Math.abs(found.phase - phase) <= 1e-12, `${found.phase} instead of ${phase}`);
    assert.ok(Math.abs(found.distance - gap) <= 1e-12, `${found.distance} instead of ${gap}`);
    assert.equal(found.piece, piece);
  }
  assert.equal(reads.count, 4);
});

test("a cubic with several feet gives the nearest one", () => {
  // The curve is y = 4 x (x - 1/2) (x - 1) on x from 0 to 1, closed far below. It is odd about its middle.
  const wave: Controls = [at(0, 0), at(1 / 3, 2 / 3), at(2 / 3, -2 / 3), at(1, 0)];
  const { ring } = ringOf(0, [wave, side(at(1, 0), at(0.5, -9)), side(at(0.5, -9), at(0, 0))]);
  const place = prepareRingPlace(ring);
  // From a point of the curve along its normal, less than its least radius of curvature.
  for (const x of [0.1, 0.25, 0.5, 0.8]) {
    const y: number = 4 * x * (x - 0.5) * (x - 1);
    const slope: number = 12 * x * x - 12 * x + 2;
    const step: number = 0.02 / Math.hypot(1, slope);
    const found = place(at(x - slope * step, y + step));
    assert.ok(Math.abs(found.phase - x / 3) <= 1e-12, `${found.phase} instead of ${x / 3}`);
    assert.ok(Math.abs(found.distance - 0.02) <= 1e-12, `${found.distance}`);
    assert.equal(found.piece, 0);
  }
});
