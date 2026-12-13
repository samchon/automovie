import type { AutoMovieSkinJoint, AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanBodyWeightSamples } from "./prepareHumanBodyWeightSamples";

/**
 * @evidence contracts/development/common.md#meaningful-documentation Two samples within the coincidence tolerance can face opposite ways. The first entry in a spatial search need not be the one on the supported sheet.
 * @evidence contracts/development/testing.md#behavioral-verification Query the same midpoint from both sides and edge-on. Include coincident donors, a subnanometre gap and an ordinary pair with equal distances.
 * @evidence contracts/development/testing.md#independent-expectations Opposing donors have disjoint unit influences. Each outward direction selects its own bone. A perpendicular normal has no support and must leave the row empty for inpainting.
 */
test("preserves directional support at tied and coincident donors", (): void => {
  for (const halfGap of [0, 5e-10, 0.01]) {
    const read: ReturnType<typeof prepareHumanBodyWeightSamples> =
      prepareHumanBodyWeightSamples(
        [0, 0, -halfGap, 0, 0, halfGap],
        (row: Map<AutoMovieSkinJoint, number>, vertex: number, share: number): void => {
          row.set(vertex === 0 ? "hips" : "spine", share);
        },
        (vertex: number, normal: AutoMovieVector3Tuple): number =>
          Math.max(0, vertex === 0 ? -normal[2] : normal[2]),
      );
    for (const z of [-1, 1, 0]) {
      const row: Map<AutoMovieSkinJoint, number> = new Map();
      read([0, 0, 0], row, [z === 0 ? 1 : 0, 0, z]);
      assert.equal(row.size, z === 0 ? 0 : 1);
      if (z !== 0)
        assert.ok(
          Math.abs((row.get(z < 0 ? "hips" : "spine") ?? 0) - 1) < 1e-12,
          `half-gap ${halfGap} m, normal Z ${z}, row ${JSON.stringify([...row])}`,
        );
    }
  }
});

test("uses Wendland C2 compact RBF weights without Shepard 1/d^2 terracing", (): void => {
  // Three collinear donors at x = 0, 1, 4 (R = 4 - x for x in (0, 1)) give
  // closed-form Wendland C2 weights psi_{3,1}(t) = (1 - t)^4 (4t + 1).
  const read: ReturnType<typeof prepareHumanBodyWeightSamples> =
    prepareHumanBodyWeightSamples(
      [0, 0, 0, 1, 0, 0, 4, 0, 0],
      (row: Map<AutoMovieSkinJoint, number>, vertex: number, share: number): void => {
        const bone: AutoMovieSkinJoint =
          vertex === 0 ? "hips" : vertex === 1 ? "spine" : "chest";
        row.set(bone, share);
      },
      (): number => 1,
    );
  const wendland = (t: number): number => (1 - t) ** 4 * (4 * t + 1);
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  const x: number = 0.25;
  const r: number = 4 - x;
  read([x, 0, 0], row, [0, 0, 1]);
  const k0: number = wendland(x / r);
  const k1: number = wendland((1 - x) / r);
  assert.ok(Math.abs((row.get("hips") ?? 0) - k0 / (k0 + k1)) < 1e-12);
  assert.ok(Math.abs((row.get("spine") ?? 0) - k1 / (k0 + k1)) < 1e-12);
  assert.equal(row.get("chest"), undefined);

  // On a uniform linear ramp across 65 spaced donors (spacing h = 1),
  // modified Shepard concentrates slope to ~2/h at the midpoint between
  // adjacent donors, whereas Wendland C2 stays strictly near the true 1/h ramp.
  const count: number = 65;
  const positions: number[] = [];
  for (let i: number = 0; i < count; ++i) positions.push(i, 0, 0);
  const ramp: ReturnType<typeof prepareHumanBodyWeightSamples> =
    prepareHumanBodyWeightSamples(
      positions,
      (out: Map<AutoMovieSkinJoint, number>, vertex: number, share: number): void => {
        const value: number = vertex / (count - 1);
        out.set("spine", (out.get("spine") ?? 0) + share * value);
        out.set("hips", (out.get("hips") ?? 0) + share * (1 - value));
      },
      (): number => 1,
    );
  const sampleAt = (coord: number): number => {
    const out: Map<AutoMovieSkinJoint, number> = new Map();
    ramp([coord, 0, 0], out, [0, 0, 1]);
    return out.get("spine") ?? 0;
  };
  const eps: number = 1e-3;
  const midSlope: number = (sampleAt(32.5 + eps) - sampleAt(32.5 - eps)) / (2 * eps);
  const trueSlope: number = 1 / (count - 1);
  assert.ok(
    Math.abs(midSlope / trueSlope - 1) < 0.05,
    `expected Wendland C2 ramp slope near 1.0x true slope, got ${(midSlope / trueSlope).toFixed(4)}x`,
  );
});
