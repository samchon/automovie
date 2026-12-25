import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPlacedUnits } from "../staging-reporting/IPlacedUnits";
import { samplePlaced } from "./samplePlaced";
import { spansBelow } from "./spansBelow";

describe("samplePlaced conservative advancement", (): void => {
  test("never skips a short crossing shorter than a quarter frame", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "ball-a",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "sphere",
              id: "ball-b",
              material: "rubber",
              radius: 0.05,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
        },
      ],
    });
    assert.equal(prepared.success, true);

    // Sphere B sweeps past sphere A at 20 m/s along x, crossing within 0.002 m at t = 0.004 s (shorter than FRAME_STEP / 4 = 0.00833 s).
    const speed: number = 20;
    const hitTime: number = 0.004;
    const placed: IPlacedUnits = {
      bodies: prepared.value,
      knots: new Float64Array(0),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (unit) => (unit === 1 ? speed : 0),
      place: (second, out) => {
        out.fill(0);
        // Link 0 stationary at origin.
        out[6] = 1;
        // Link 1 passes at x = speed * (second - hitTime), y = 0.102 (surface gap at t = hitTime is 0.002 m).
        out[7] = speed * (second - hitTime);
        out[8] = 0.102;
        out[13] = 1;
      },
    };
    const pair: IAskedPair = {
      a: 0,
      b: 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 0.02,
        slack: 0.0025,
        statement: -1,
        away: true,
        yields: null,
      },
    };
    const [sampled] = samplePlaced(placed, [pair], ({ law }) => law.gap, { start: 0, end: 0.05 });
    assert.ok(sampled !== undefined && sampled.missing === null);
    const breaches = spansBelow(sampled, pair.law.gap - pair.law.slack);
    assert.ok(breaches.length > 0, "short fast crossing must be detected");
    assert.ok(breaches[0]!.least < pair.law.gap - pair.law.slack);
  });
});
