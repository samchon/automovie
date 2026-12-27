import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_LUMBAR_SHARE } from "./HUMAN_LUMBAR_SHARE";
import { humanSpineCurve } from "./humanSpineCurve";

const PELVIS: AutoMovieVector3Tuple = [-18, 880, 0];
const NECK: AutoMovieVector3Tuple = [10, 1430, 0];

/** Direction of the curve at a share, in degrees forward of upright. */
function lean(curve: ReturnType<typeof humanSpineCurve>, share: number): number {
  const [a, b] = [curve(share - 1e-5), curve(share + 1e-5)];
  return AutoMovieGeometryMath.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
}

function near(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple, tolerance: number = 1e-9): void {
  assert.ok(AutoMovieGeometryMath.hypot(actual[0] - expected[0], actual[1] - expected[1], actual[2] - expected[2]) <= tolerance, `${actual} is not ${expected}`);
}

describe("the curve of the spine", (): void => {
  test("runs from the person's own hips to the person's own neck", (): void => {
    for (const height of [850, 950]) {
      const pelvis: AutoMovieVector3Tuple = [-18, height, 0];
      const curve = humanSpineCurve(pelvis, NECK, { lordotic: 44, kyphotic: 50.1 });
      near(curve(0), pelvis);
      near(curve(1), NECK);
    }
  });

  test("turns back by the lordosis and forward by the kyphosis", (): void => {
    const curve = humanSpineCurve(PELVIS, NECK, { lordotic: 50, kyphotic: 40 });
    const [root, bend, top] = [1e-4, HUMAN_LUMBAR_SHARE, 1 - 1e-4].map((share) => lean(curve, share));
    assert.ok(Math.abs(root! - bend! - 50) < 0.1, `${root! - bend!}`);
    assert.ok(Math.abs(top! - bend! - 40) < 0.1, `${top! - bend!}`);
  });

  test("carries the lower back ahead of the straight way and the upper back behind it", (): void => {
    const curve = humanSpineCurve([0, 0, 0], [0, 500, 0], { lordotic: 44, kyphotic: 50 });
    assert.ok(curve(HUMAN_LUMBAR_SHARE / 2)[0] > 5);
    assert.ok(curve(0.8)[0] < -5);
  });

  test("is the straight way without its angles", (): void => {
    const curve = humanSpineCurve(PELVIS, NECK, { lordotic: 0, kyphotic: 0 });
    for (const share of [0.245, 0.617])
      near(curve(share), PELVIS.map((value, i) => value + share * (NECK[i]! - value)) as AutoMovieVector3Tuple);
  });

  test("stands on a neck straight ahead of the hips as well", (): void => {
    const curve = humanSpineCurve([0, 900, 0], [500, 900, 0], { lordotic: 30, kyphotic: 30 });
    near(curve(1), [500, 900, 0]);
    const [forward, up, side] = curve(0.5);
    assert.ok(forward > 0 && forward < 500);
    near([forward, up, side], [forward, 900, 0]);
  });
});
