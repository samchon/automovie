import type { IAutoMovieJointCoupling } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const prepareApplyCoupling = SharedKinematics.prepareApplyCoupling;
import { prepareCouplingRange } from "./prepareCouplingRange";

describe("prepareCouplingRange", () => {
  const couplings: readonly IAutoMovieJointCoupling[] = [
    { type: "ratio", leader: "drive", ratio: -2, offset: 5 },
    {
      type: "table",
      leader: "drive",
      points: [
        { leader: -100, follower: 3 },
        { leader: 20, follower: -4 },
        { leader: 90, follower: 8 },
        { leader: 300, follower: 1 },
      ],
    },
    { type: "crankSlider", leader: "drive", crank: 1, rod: 3, offset: 0.5, dead: 30 },
    { type: "crankSlider", leader: "drive", crank: 1, rod: 2.2, offset: -1 },
  ];

  test("holds every value the follower takes and reaches both of its ends", () => {
    for (const coupling of couplings) {
      const apply = prepareApplyCoupling(coupling);
      const range = prepareCouplingRange(coupling);
      for (const [min, max] of [
        [-400, -390],
        [-200, 10],
        [0, 0],
        [25, 35],
        [60, 250],
        [150, 400],
        [-50, 800],
      ] as const) {
        const held = range({ min, max });
        let least: number = Infinity;
        let greatest: number = -Infinity;
        for (let i: number = 0; i <= 20000; ++i) {
          const value: number = apply(min + ((max - min) * i) / 20000);
          least = Math.min(least, value);
          greatest = Math.max(greatest, value);
        }
        assert.ok(held.min <= least + 1e-12 && held.max >= greatest - 1e-12);
        assert.ok(least - held.min < 1e-3 && held.max - greatest < 1e-3);
      }
    }
  });

  test("a shaft that never stops drives a slider through its whole stroke", () => {
    const { min, max } = prepareCouplingRange({
      type: "crankSlider",
      leader: "drive",
      crank: 1,
      rod: 3,
    })({ min: -Infinity, max: Infinity });
    assert.ok(Math.abs(min + 2) < 1e-12 && Math.abs(max) < 1e-12);
  });
});
